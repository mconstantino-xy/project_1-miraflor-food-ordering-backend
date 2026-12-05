import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

@Injectable()
export class OrdersService {
  constructor(private readonly db: DatabaseService) {}

  // GET ALL ORDERS WITH CUSTOMER AND FOOD DETAILS
  async getAll(userId: number, role: string) {
    const isAdmin = role === 'admin';

    const sql = isAdmin
      ? `
        SELECT
          o.order_id,
          o.user_id,
          o.restaurant_id,
          o.order_date,
          o.total_amount,
          o.order_status,
          u.username AS customer_name
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
        ORDER BY o.order_date DESC
      `
      : `
        SELECT
          o.order_id,
          o.user_id,
          o.restaurant_id,
          o.order_date,
          o.total_amount,
          o.order_status,
          u.username AS customer_name
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
        WHERE o.user_id = ?
        ORDER BY o.order_date DESC
      `;

    const params = isAdmin ? [] : [userId];

    const [orders] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(sql, params);

    if (orders.length === 0) {
      return [];
    }

    const orderIds = orders.map((order) => order.order_id);
    const placeholders = orderIds.map(() => '?').join(', ');

    const [details] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(
        `
          SELECT
            od.order_detail_id,
            od.order_id,
            od.food_item_id,
            fi.food_name,
            od.quantity,
            od.price,
            od.subtotal
          FROM order_detail od
          LEFT JOIN food_item fi
            ON fi.food_item_id = od.food_item_id
          WHERE od.order_id IN (${placeholders})
          ORDER BY od.order_detail_id ASC
        `,
        orderIds,
      );

    const itemsByOrder = new Map<number, RowDataPacket[]>();

    for (const detail of details) {
      const orderId = Number(detail.order_id);

      if (!itemsByOrder.has(orderId)) {
        itemsByOrder.set(orderId, []);
      }

      itemsByOrder.get(orderId)!.push(detail);
    }

    return orders.map((order) => ({
      ...order,
      items: itemsByOrder.get(Number(order.order_id)) || [],
    }));
  }

  // GET ONE ORDER WITH CUSTOMER AND FOOD DETAILS
  async getOne(id: number, userId: number, role: string) {
    const isAdmin = role === 'admin';

    const sql = isAdmin
      ? `
        SELECT
          o.order_id,
          o.user_id,
          o.restaurant_id,
          o.order_date,
          o.total_amount,
          o.order_status,
          u.username AS customer_name
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
        WHERE o.order_id = ?
      `
      : `
        SELECT
          o.order_id,
          o.user_id,
          o.restaurant_id,
          o.order_date,
          o.total_amount,
          o.order_status,
          u.username AS customer_name
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
        WHERE o.order_id = ? AND o.user_id = ?
      `;

    const params = isAdmin ? [id] : [id, userId];

    const [orders] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(sql, params);

    if (!orders.length) {
      throw new NotFoundException('Order not found');
    }

    const [details] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(
        `
          SELECT
            od.order_detail_id,
            od.order_id,
            od.food_item_id,
            fi.food_name,
            od.quantity,
            od.price,
            od.subtotal
          FROM order_detail od
          LEFT JOIN food_item fi
            ON fi.food_item_id = od.food_item_id
          WHERE od.order_id = ?
          ORDER BY od.order_detail_id ASC
        `,
        [id],
      );

    return {
      ...orders[0],
      items: details,
    };
  }

  // CREATE ORDER
  async create(data: { restaurant_id: number }, userId: number) {
    if (!data?.restaurant_id) {
      throw new BadRequestException('Restaurant ID is required');
    }

    const [restaurant] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(
        `
          SELECT restaurant_id
          FROM restaurant
          WHERE restaurant_id = ? AND status = ?
        `,
        [data.restaurant_id, 'Active'],
      );

    if (!restaurant.length) {
      throw new BadRequestException('Restaurant is not available');
    }

    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>(
        `
          INSERT INTO orders
            (user_id, restaurant_id, total_amount, order_status)
          VALUES (?, ?, 0, 'Pending')
        `,
        [userId, data.restaurant_id],
      );

    return {
      message: 'Order created successfully',
      order_id: result.insertId,
    };
  }

  // UPDATE ORDER
  async update(
    id: number,
    data: {
      user_id?: number;
      restaurant_id?: number;
      total_amount?: number;
      order_status?: string;
    },
  ) {
    const [rows] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(
        'SELECT * FROM orders WHERE order_id = ?',
        [id],
      );

    if (!rows.length) {
      throw new NotFoundException('Order not found');
    }

    const allowedStatuses = [
      'Pending',
      'Preparing',
      'Out for Delivery',
      'Cancelled',
      'Delivered',
    ];

    if (
      data.order_status &&
      !allowedStatuses.includes(data.order_status)
    ) {
      throw new BadRequestException('Invalid order status');
    }

    await this.db.getPool().execute(
      `
        UPDATE orders
        SET restaurant_id = ?,
            order_status = ?
        WHERE order_id = ?
      `,
      [
        data.restaurant_id ?? rows[0].restaurant_id,
        data.order_status ?? rows[0].order_status,
        id,
      ],
    );

    return {
      message: 'Order updated successfully',
    };
  }

  // DELETE ORDER
  async delete(id: number) {
    const [rows] = await this.db
      .getPool()
      .execute<RowDataPacket[]>(
        'SELECT order_id FROM orders WHERE order_id = ?',
        [id],
      );

    if (!rows.length) {
      throw new NotFoundException('Order not found');
    }

    await this.db.getPool().execute(
      'DELETE FROM orders WHERE order_id = ?',
      [id],
    );

    return {
      message: 'Order deleted successfully',
    };
  }
}