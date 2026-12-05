
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  private pool = () => this.db.getPool();

  async createUser(
    username: string,
    password: string,
    role = 'customer',
  ) {
    const cleanUsername = username?.trim();

    if (!cleanUsername || !password) {
      throw new BadRequestException(
        'Username and password are required',
      );
    }

    if (role !== 'customer' && role !== 'admin') {
      throw new BadRequestException('Invalid user role');
    }

    const hashed = await bcrypt.hash(password, 10);

    try {
      const [result] = await this.pool().execute<ResultSetHeader>(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [cleanUsername, hashed, role],
      );

      return {
        id: result.insertId,
        username: cleanUsername,
        role,
      };
    } catch (error) {
      const dbError = error as { code?: string };

      if (dbError.code === 'ER_DUP_ENTRY') {
        throw new ConflictException(
          'Username already exists. Please choose another username.',
        );
      }

      throw error;
    }
  }

  async findByUsername(username: string) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT id, username, password, role, refresh_token FROM users WHERE username = ?',
      [username],
    );

    return rows[0] || null;
  }

  async findById(id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT id, username, role FROM users WHERE id = ?',
      [id],
    );

    if (rows.length === 0) {
      throw new NotFoundException('User not found');
    }

    return rows[0];
  }

  async getAll() {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT id, username, role FROM users',
    );

    return rows;
  }

  async updateUser(
    id: number,
    partial: {
      username?: string;
      password?: string;
      role?: string;
    },
  ) {
    await this.findById(id);

    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (partial.username !== undefined) {
      if (!partial.username.trim()) {
        throw new BadRequestException('Username cannot be empty');
      }

      fields.push('username = ?');
      values.push(partial.username.trim());
    }

    if (partial.password !== undefined) {
      if (!partial.password) {
        throw new BadRequestException('Password cannot be empty');
      }

      const hashed = await bcrypt.hash(partial.password, 10);
      fields.push('password = ?');
      values.push(hashed);
    }

    if (partial.role !== undefined) {
      if (!['customer', 'admin'].includes(partial.role)) {
        throw new BadRequestException('Invalid user role');
      }

      fields.push('role = ?');
      values.push(partial.role);
    }

    if (fields.length === 0) {
      throw new BadRequestException(
        'No user information provided to update',
      );
    }

    values.push(id);

    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

    try {
      await this.pool().execute<ResultSetHeader>(sql, values);
    } catch (error) {
      const dbError = error as { code?: string };

      if (dbError.code === 'ER_DUP_ENTRY') {
        throw new ConflictException(
          'Username already exists. Please choose another username.',
        );
      }

      throw error;
    }

    return this.findById(id);
  }

  async deleteUser(id: number) {
    await this.findById(id);

    const [result] = await this.pool().execute<ResultSetHeader>(
      'DELETE FROM users WHERE id = ?',
      [id],
    );

    if (result.affectedRows === 0) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'User deleted successfully',
    };
  }

  async setRefreshToken(
    id: number,
    refreshToken: string | null,
  ) {
    const [result] = await this.pool().execute<ResultSetHeader>(
      'UPDATE users SET refresh_token = ? WHERE id = ?',
      [refreshToken, id],
    );

    if (result.affectedRows === 0) {
      throw new NotFoundException('User not found');
    }
  }

  async findByRefreshToken(refreshToken: string) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      'SELECT id, username, role FROM users WHERE refresh_token = ?',
      [refreshToken],
    );

    return rows[0] || null;
  }
}
