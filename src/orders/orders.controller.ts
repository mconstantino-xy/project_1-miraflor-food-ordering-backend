
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';

import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  getAll() {
    return this.ordersService.getAll();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.ordersService.getOne(Number(id));
  }

  @Post()
  create(
    @Body()
    body: {
      user_id: number;
      restaurant_id: number;
      total_amount?: number;
      order_status?: string;
    },
  ) {
    return this.ordersService.create(body);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: {
      user_id?: number;
      restaurant_id?: number;
      total_amount?: number;
      order_status?: string;
    },
  ) {
    return this.ordersService.update(Number(id), body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.ordersService.delete(Number(id));
  }
}
