
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

@Injectable()
export class RestaurantService {
  constructor(private readonly db: DatabaseService) {}

  // GET ALL RESTAURANTS
  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM restaurant',
    );

    return rows;
  }

  // GET RESTAURANT BY ID
  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM restaurant WHERE restaurant_id = ?',
      [id],
    );

    if (rows.length === 0) {
      throw new NotFoundException('Restaurant not found');
    }

    return rows[0];
  }

  // CREATE RESTAURANT
  async create(data: {
    restaurant_name: string;
    phone?: string;
    address?: string;
    status?: string;
  }) {
    if (!data || !data.restaurant_name?.trim()) {
      throw new BadRequestException(
        'Restaurant name is required',
      );
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO restaurant
       (restaurant_name, phone, address, status)
       VALUES (?, ?, ?, ?)`,
      [
        data.restaurant_name.trim(),
        data.phone ?? null,
        data.address ?? null,
        data.status ?? 'Active',
      ],
    );

    return {
      message: 'Restaurant created successfully',
      restaurant_id: result.insertId,
    };
  }

  // UPDATE RESTAURANT
  async update(
    id: number,
    data: {
      restaurant_name?: string;
      phone?: string;
      address?: string;
      status?: string;
    },
  ) {
    const existing: any = await this.getOne(id);

    await this.db.getPool().execute(
      `UPDATE restaurant
       SET restaurant_name = ?,
           phone = ?,
           address = ?,
           status = ?
       WHERE restaurant_id = ?`,
      [
        data.restaurant_name ?? existing.restaurant_name,
        data.phone ?? existing.phone,
        data.address ?? existing.address,
        data.status ?? existing.status,
        id,
      ],
    );

    return {
      message: 'Restaurant updated successfully',
    };
  }

  // DELETE RESTAURANT
  async delete(id: number) {
    await this.getOne(id);

    await this.db.getPool().execute(
      'DELETE FROM restaurant WHERE restaurant_id = ?',
      [id],
    );

    return {
      message: 'Restaurant deleted successfully',
    };
  }
}
