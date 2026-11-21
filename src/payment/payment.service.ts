import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

@Injectable()
export class PaymentService {
  constructor(private readonly db: DatabaseService) {}

  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM payment',
    );
    return rows;
  }

  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM payment WHERE payment_id = ?',
      [id],
    );
    if (!rows.length) throw new NotFoundException('Payment not found');
    return rows[0];
  }

  async create(data: {
    order_id: number;
    payment_method: string;
    amount: number;
    payment_status?: string;
  }) {
    if (
      !data?.order_id ||
      !data?.payment_method?.trim() ||
      data.amount === undefined
    ) {
      throw new BadRequestException('Order, payment method and amount are required');
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO payment
       (order_id, payment_method, amount, payment_status)
       VALUES (?, ?, ?, ?)`,
      [
        data.order_id,
        data.payment_method.trim(),
        data.amount,
        data.payment_status ?? 'Pending',
      ],
    );

    return {
      message: 'Payment created successfully',
      payment_id: result.insertId,
    };
  }

  async update(id: number, data: {
    order_id?: number;
    payment_method?: string;
    amount?: number;
    payment_status?: string;
  }) {
    const existing: any = await this.getOne(id);

    await this.db.getPool().execute(
      `UPDATE payment SET
       order_id = ?, payment_method = ?, amount = ?, payment_status = ?
       WHERE payment_id = ?`,
      [
        data.order_id ?? existing.order_id,
        data.payment_method ?? existing.payment_method,
        data.amount ?? existing.amount,
        data.payment_status ?? existing.payment_status,
        id,
      ],
    );

    return { message: 'Payment updated successfully' };
  }

  async delete(id: number) {
    await this.getOne(id);
    await this.db.getPool().execute(
      'DELETE FROM payment WHERE payment_id = ?',
      [id],
    );
    return { message: 'Payment deleted successfully' };
  }
}