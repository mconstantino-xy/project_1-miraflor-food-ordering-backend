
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

  // GET ALL ORDERS
  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM orders',
    );

    return rows;
  }

  // GET ORDER BY ID
  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM orders WHERE order_id = ?',
      [id],
    );

    if (rows.length === 0) {
      throw new NotFoundException('Order not found');
    }

    return rows[0];
  }

  // CREATE ORDER
  async create(data: {
    user_id: number;
    restaurant_id: number;
    total_amount?: number;
    order_status?: string;
  }) {
    if (!data || !data.user_id || !data.restaurant_id) {
      throw new BadRequestException(
        'User ID and Restaurant ID are required',
      );
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO orders
       (user_id, restaurant_id, total_amount, order_status)
       VALUES (?, ?, ?, ?)`,
      [
        data.user_id,
        data.restaurant_id,
        data.total_amount ?? 0,
        data.order_status ?? 'Pending',
      ],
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
    const existing: any = await this.getOne(id);

    await this.db.getPool().execute(
      `UPDATE orders
       SET user_id = ?,
           restaurant_id = ?,
           total_amount = ?,
           order_status = ?
       WHERE order_id = ?`,
      [
        data.user_id ?? existing.user_id,
        data.restaurant_id ?? existing.restaurant_id,
        data.total_amount ?? existing.total_amount,
        data.order_status ?? existing.order_status,
        id,
      ],
    );

    return {
      message: 'Order updated successfully',
    };
  }

  // DELETE ORDER
  async delete(id: number) {
    await this.getOne(id);

    await this.db.getPool().execute(
      'DELETE FROM orders WHERE order_id = ?',
      [id],
    );

    return {
      message: 'Order deleted successfully',
    };
  }
}
