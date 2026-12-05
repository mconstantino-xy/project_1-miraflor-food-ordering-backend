import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

@Injectable()
export class PaymentService {
  constructor(private readonly db: DatabaseService) {}

  async getAll(userId: number, role: string) {
    const sql = role === 'admin'
      ? 'SELECT p.* FROM payment p'
      : `SELECT p.* FROM payment p
         INNER JOIN orders o ON o.order_id = p.order_id
         WHERE o.user_id = ?`;

    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      sql, role === 'admin' ? [] : [userId],
    );
    return rows;
  }

  async getOne(id: number, userId: number, role: string) {
    const sql = role === 'admin'
      ? 'SELECT p.* FROM payment p WHERE p.payment_id = ?'
      : `SELECT p.* FROM payment p
         INNER JOIN orders o ON o.order_id = p.order_id
         WHERE p.payment_id = ? AND o.user_id = ?`;

    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      sql, role === 'admin' ? [id] : [id, userId],
    );

    if (!rows.length) throw new NotFoundException('Payment not found');
    return rows[0];
  }

  async create(data: {
    order_id: number;
    payment_method: string;
  }, userId: number) {
    if (!data?.order_id || !data?.payment_method?.trim()) {
      throw new BadRequestException('Order and payment method are required');
    }

    const methods = ['COD', 'GCash'];
    if (!methods.includes(data.payment_method)) {
      throw new BadRequestException('Invalid payment method');
    }

    const [orders] = await this.db.getPool().execute<RowDataPacket[]>(
      `SELECT order_id, total_amount FROM orders
       WHERE order_id = ? AND user_id = ? AND order_status = 'Pending'`,
      [data.order_id, userId],
    );

    if (!orders.length) {
      throw new NotFoundException('Pending order not found');
    }

    const amount = Number(orders[0].total_amount);

    if (amount <= 0) {
      throw new BadRequestException('Order has no items');
    }

    const [existing] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT payment_id FROM payment WHERE order_id = ?',
      [data.order_id],
    );

    if (existing.length) {
      throw new BadRequestException('Payment already exists for this order');
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO payment
       (order_id, payment_method, amount, payment_status)
       VALUES (?, ?, ?, 'Pending')`,
      [data.order_id, data.payment_method, amount],
    );

    return {
      message: 'Payment created successfully',
      payment_id: result.insertId,
      amount,
      payment_status: 'Pending',
    };
  }

  async update(id: number, data: { payment_status?: string }) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM payment WHERE payment_id = ?', [id],
    );

    if (!rows.length) throw new NotFoundException('Payment not found');

    const statuses = ['Pending', 'Paid', 'Failed', 'Refunded'];
    if (data.payment_status && !statuses.includes(data.payment_status)) {
      throw new BadRequestException('Invalid payment status');
    }

    await this.db.getPool().execute(
      'UPDATE payment SET payment_status = ? WHERE payment_id = ?',
      [data.payment_status ?? rows[0].payment_status, id],
    );

    return { message: 'Payment updated successfully' };
  }

  async delete(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT payment_id FROM payment WHERE payment_id = ?', [id],
    );

    if (!rows.length) throw new NotFoundException('Payment not found');

    await this.db.getPool().execute(
      'DELETE FROM payment WHERE payment_id = ?', [id],
    );

    return { message: 'Payment deleted successfully' };
  }
}