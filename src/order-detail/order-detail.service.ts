import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

@Injectable()
export class OrderDetailService {
  constructor(private readonly db: DatabaseService) {}

  async getAll(userId: number, role: string) {
    const sql = role === 'admin'
      ? `SELECT od.* FROM order_detail od`
      : `SELECT od.* FROM order_detail od
         INNER JOIN orders o ON o.order_id = od.order_id
         WHERE o.user_id = ?`;

    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      sql, role === 'admin' ? [] : [userId],
    );
    return rows;
  }

  async getOne(id: number, userId: number, role: string) {
    const sql = role === 'admin'
      ? `SELECT od.* FROM order_detail od WHERE od.order_detail_id = ?`
      : `SELECT od.* FROM order_detail od
         INNER JOIN orders o ON o.order_id = od.order_id
         WHERE od.order_detail_id = ? AND o.user_id = ?`;

    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      sql, role === 'admin' ? [id] : [id, userId],
    );

    if (!rows.length) {
      throw new NotFoundException('Order detail not found');
    }
    return rows[0];
  }

  async create(data: {
    order_id: number;
    food_item_id: number;
    quantity: number;
  }, userId: number) {
    if (
      !data?.order_id ||
      !data?.food_item_id ||
      !Number.isInteger(data.quantity) ||
      data.quantity < 1
    ) {
      throw new BadRequestException('Valid order, food item and quantity are required');
    }

    const pool = this.db.getPool();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [orders] = await connection.execute<RowDataPacket[]>(
        `SELECT order_id FROM orders
         WHERE order_id = ? AND user_id = ? AND order_status = 'Pending'
         FOR UPDATE`,
        [data.order_id, userId],
      );

      if (!orders.length) {
        throw new NotFoundException('Pending order not found');
      }

      const [foods] = await connection.execute<RowDataPacket[]>(
        `SELECT food_item_id, price FROM food_item
         WHERE food_item_id = ? AND availability = 'Available'`,
        [data.food_item_id],
      );

      if (!foods.length) {
        throw new BadRequestException('Food item is not available');
      }

      const price = Number(foods[0].price);
      const subtotal = price * data.quantity;

      const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO order_detail
         (order_id, food_item_id, quantity, price, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [data.order_id, data.food_item_id, data.quantity, price, subtotal],
      );

      await connection.execute(
        `UPDATE orders SET total_amount =
         (SELECT COALESCE(SUM(subtotal), 0)
          FROM order_detail WHERE order_id = ?)
         WHERE order_id = ?`,
        [data.order_id, data.order_id],
      );

      await connection.commit();

      return {
        message: 'Order detail created successfully',
        order_detail_id: result.insertId,
        subtotal,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async update(id: number, data: { quantity?: number }) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM order_detail WHERE order_detail_id = ?', [id],
    );

    if (!rows.length) throw new NotFoundException('Order detail not found');

    const quantity = data.quantity ?? Number(rows[0].quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Quantity must be at least 1');
    }

    const price = Number(rows[0].price);
    const subtotal = quantity * price;
    const orderId = rows[0].order_id;

    await this.db.getPool().execute(
      `UPDATE order_detail SET quantity = ?, subtotal = ?
       WHERE order_detail_id = ?`,
      [quantity, subtotal, id],
    );

    await this.db.getPool().execute(
      `UPDATE orders SET total_amount =
       (SELECT COALESCE(SUM(subtotal), 0)
        FROM order_detail WHERE order_id = ?)
       WHERE order_id = ?`,
      [orderId, orderId],
    );

    return { message: 'Order detail updated successfully' };
  }

  async delete(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT order_id FROM order_detail WHERE order_detail_id = ?', [id],
    );

    if (!rows.length) throw new NotFoundException('Order detail not found');

    const orderId = rows[0].order_id;

    await this.db.getPool().execute(
      'DELETE FROM order_detail WHERE order_detail_id = ?', [id],
    );

    await this.db.getPool().execute(
      `UPDATE orders SET total_amount =
       (SELECT COALESCE(SUM(subtotal), 0)
        FROM order_detail WHERE order_id = ?)
       WHERE order_id = ?`,
      [orderId, orderId],
    );

    return { message: 'Order detail deleted successfully' };
  }
}