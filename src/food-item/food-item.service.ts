import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

@Injectable()
export class FoodItemService {
  constructor(private readonly db: DatabaseService) {}

  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM food_item',
    );
    return rows;
  }

  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM food_item WHERE food_item_id = ?',
      [id],
    );
    if (!rows.length) throw new NotFoundException('Food item not found');
    return rows[0];
  }

  async create(data: {
    restaurant_id: number;
    category_id: number;
    food_name: string;
    description?: string;
    price: number;
    availability?: string;
  }) {
    if (
      !data?.restaurant_id ||
      !data?.category_id ||
      !data?.food_name?.trim() ||
      data.price === undefined
    ) {
      throw new BadRequestException('Restaurant, category, food name and price are required');
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO food_item
       (restaurant_id, category_id, food_name, description, price, availability)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.restaurant_id,
        data.category_id,
        data.food_name.trim(),
        data.description ?? null,
        data.price,
        data.availability ?? 'Available',
      ],
    );

    return {
      message: 'Food item created successfully',
      food_item_id: result.insertId,
    };
  }

  async update(id: number, data: {
    restaurant_id?: number;
    category_id?: number;
    food_name?: string;
    description?: string;
    price?: number;
    availability?: string;
  }) {
    const existing: any = await this.getOne(id);

    await this.db.getPool().execute(
      `UPDATE food_item SET
       restaurant_id = ?, category_id = ?, food_name = ?,
       description = ?, price = ?, availability = ?
       WHERE food_item_id = ?`,
      [
        data.restaurant_id ?? existing.restaurant_id,
        data.category_id ?? existing.category_id,
        data.food_name ?? existing.food_name,
        data.description ?? existing.description,
        data.price ?? existing.price,
        data.availability ?? existing.availability,
        id,
      ],
    );

    return { message: 'Food item updated successfully' };
  }

  async delete(id: number) {
    await this.getOne(id);
    await this.db.getPool().execute(
      'DELETE FROM food_item WHERE food_item_id = ?',
      [id],
    );
    return { message: 'Food item deleted successfully' };
  }
}