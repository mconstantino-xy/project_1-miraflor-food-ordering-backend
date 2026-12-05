import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

@Injectable()
export class DeliveryService {
  constructor(private readonly db: DatabaseService) {}

  async getAll(userId: number, role: string) {
    const sql = role === 'admin'
      ? 'SELECT d.* FROM delivery d'
      : `SELECT d.* FROM delivery d
         INNER JOIN orders o ON o.order_id = d.order_id
         WHERE o.user_id = ?`;

    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      sql, role === 'admin' ? [] : [userId],
    );
    return rows;
  }

  async getOne(id: number, userId: number, role: string) {
    const sql = role === 'admin'
      ? 'SELECT d.* FROM delivery d WHERE d.delivery_id = ?'
      : `SELECT d.* FROM delivery d
         INNER JOIN orders o ON o.order_id = d.order_id
         WHERE d.delivery_id = ? AND o.user_id = ?`;

    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      sql, role === 'admin' ? [id] : [id, userId],
    );

    if (!rows.length) throw new NotFoundException('Delivery not found');
    return rows[0];
  }

  async create(data: {
    order_id: number;
    delivery_address: string;
  }, userId: number) {
    if (!data?.order_id || !data?.delivery_address?.trim()) {
      throw new BadRequestException('Order and delivery address are required');
    }

    const [orders] = await this.db.getPool().execute<RowDataPacket[]>(
      `SELECT order_id FROM orders
       WHERE order_id = ? AND user_id = ? AND order_status = 'Pending'`,
      [data.order_id, userId],
    );

    if (!orders.length) {
      throw new NotFoundException('Pending order not found');
    }

    const [existing] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT delivery_id FROM delivery WHERE order_id = ?',
      [data.order_id],
    );

    if (existing.length) {
      throw new BadRequestException('Delivery already exists for this order');
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO delivery
       (order_id, delivery_address, delivery_status)
       VALUES (?, ?, 'Pending')`,
      [data.order_id, data.delivery_address.trim()],
    );

    return {
      message: 'Delivery created successfully',
      delivery_id: result.insertId,
      delivery_status: 'Pending',
    };
  }

  async update(id: number, data: { delivery_status?: string }) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM delivery WHERE delivery_id = ?', [id],
    );

    if (!rows.length) throw new NotFoundException('Delivery not found');

    const statuses = [
      'Pending', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled',
    ];

    if (data.delivery_status && !statuses.includes(data.delivery_status)) {
      throw new BadRequestException('Invalid delivery status');
    }

    await this.db.getPool().execute(
      'UPDATE delivery SET delivery_status = ? WHERE delivery_id = ?',
      [data.delivery_status ?? rows[0].delivery_status, id],
    );

    return { message: 'Delivery updated successfully' };
  }

  async delete(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT delivery_id FROM delivery WHERE delivery_id = ?', [id],
    );

    if (!rows.length) throw new NotFoundException('Delivery not found');

    await this.db.getPool().execute(
      'DELETE FROM delivery WHERE delivery_id = ?', [id],
    );

    return { message: 'Delivery deleted successfully' };
  }
}