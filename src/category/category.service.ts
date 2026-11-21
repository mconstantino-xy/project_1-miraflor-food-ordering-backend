import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

@Injectable()
export class CategoryService {
  constructor(private readonly db: DatabaseService) {}

  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM category',
    );
    return rows;
  }

  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM category WHERE category_id = ?',
      [id],
    );
    if (!rows.length) throw new NotFoundException('Category not found');
    return rows[0];
  }

  async create(data: { category_name: string; description?: string }) {
    if (!data?.category_name?.trim()) {
      throw new BadRequestException('Category name is required');
    }

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      'INSERT INTO category (category_name, description) VALUES (?, ?)',
      [data.category_name.trim(), data.description ?? null],
    );

    return {
      message: 'Category created successfully',
      category_id: result.insertId,
    };
  }

  async update(
    id: number,
    data: { category_name?: string; description?: string },
  ) {
    const existing: any = await this.getOne(id);

    await this.db.getPool().execute(
      `UPDATE category SET category_name = ?, description = ?
       WHERE category_id = ?`,
      [
        data.category_name ?? existing.category_name,
        data.description ?? existing.description,
        id,
      ],
    );

    return { message: 'Category updated successfully' };
  }

  async delete(id: number) {
    await this.getOne(id);
    await this.db.getPool().execute(
      'DELETE FROM category WHERE category_id = ?',
      [id],
    );
    return { message: 'Category deleted successfully' };
  }
}