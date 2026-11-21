import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

@Injectable()
export class OrderDetailService {
  constructor(private readonly db: DatabaseService) {}

  async getAll() {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM order_detail',
    );
    return rows;
  }

  async getOne(id: number) {
    const [rows] = await this.db.getPool().execute<RowDataPacket[]>(
      'SELECT * FROM order_detail WHERE order_detail_id = ?',
      [id],
    );
    if (!rows.length) throw new NotFoundException('Order detail not found');
    return rows[0];
  }

  async create(data: {
    order_id: number;
    food_item_id: number;
    quantity: number;
    price: number;
  }) {
    if (
      !data?.order_id ||
      !data?.food_item_id ||
      !data?.quantity ||
      data.price === undefined
    ) {
      throw new BadRequestException('Order, food item, quantity and price are required');
    }

    const subtotal = data.quantity * data.price;

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO order_detail
       (order_id, food_item_id, quantity, price, subtotal)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.order_id,
        data.food_item_id,
        data.quantity,
        data.price,
        subtotal,
      ],
    );

    return {
      message: 'Order detail created successfully',
      order_detail_id: result.insertId,
      subtotal,
    };
  }

  async update(id: number, data: {
    order_id?: number;
    food_item_id?: number;
    quantity?: number;
    price?: number;
  }) {
    const existing: any = await this.getOne(id);

    const quantity = data.quantity ?? existing.quantity;
    const price = data.price ?? existing.price;
    const subtotal = quantity * price;

    await this.db.getPool().execute(
      `UPDATE order_detail SET
       order_id = ?, food_item_id = ?, quantity = ?, price = ?, subtotal = ?
       WHERE order_detail_id = ?`,
      [
        data.order_id ?? existing.order_id,
        data.food_item_id ?? existing.food_item_id,
        quantity,
        price,
        subtotal,
        id,
      ],
    );

    return { message: 'Order detail updated successfully' };
  }

  async delete(id: number) {
    await this.getOne(id);
    await this.db.getPool().execute(
      'DELETE FROM order_detail WHERE order_detail_id = ?',
      [id],
    );
    return { message: 'Order detail deleted successfully' };
  }
}