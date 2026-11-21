import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

@Injectable()
export class DeliveryService {
  constructor(private readonly db: DatabaseService) {}

  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM delivery',
    );
    return rows;
  }

  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM delivery WHERE delivery_id = ?',
      [id],
    );
    if (!rows.length) throw new NotFoundException('Delivery not found');
    return rows[0];
  }

  async create(data: {
    order_id: number;
    delivery_address: string;
    delivery_status?: string;
  }) {
    if (!data?.order_id || !data?.delivery_address?.trim()) {
      throw new BadRequestException('Order ID and delivery address are required');
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO delivery
       (order_id, delivery_address, delivery_status)
       VALUES (?, ?, ?)`,
      [
        data.order_id,
        data.delivery_address.trim(),
        data.delivery_status ?? 'Pending',
      ],
    );

    return {
      message: 'Delivery created successfully',
      delivery_id: result.insertId,
    };
  }

  async update(id: number, data: {
    order_id?: number;
    delivery_address?: string;
    delivery_status?: string;
  }) {
    const existing: any = await this.getOne(id);

    await this.db.getPool().execute(
      `UPDATE delivery SET
       order_id = ?, delivery_address = ?, delivery_status = ?
       WHERE delivery_id = ?`,
      [
        data.order_id ?? existing.order_id,
        data.delivery_address ?? existing.delivery_address,
        data.delivery_status ?? existing.delivery_status,
        id,
      ],
    );

    return { message: 'Delivery updated successfully' };
  }

  async delete(id: number) {
    await this.getOne(id);
    await this.db.getPool().execute(
      'DELETE FROM delivery WHERE delivery_id = ?',
      [id],
    );
    return { message: 'Delivery deleted successfully' };
  }
}