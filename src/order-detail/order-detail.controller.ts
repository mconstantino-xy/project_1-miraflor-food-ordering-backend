import {
  Controller, Get, Post, Put, Delete, Body, Param,
} from '@nestjs/common';
import { OrderDetailService } from './order-detail.service';

@Controller('order-detail')
export class OrderDetailController {
  constructor(private readonly service: OrderDetailService) {}

  @Get()
  getAll() {
    return this.service.getAll();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.getOne(Number(id));
  }

  @Post()
  create(
    @Body()
    body: {
      order_id: number;
      food_item_id: number;
      quantity: number;
      price: number;
    },
  ) {
    return this.service.create(body);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: {
      order_id?: number;
      food_item_id?: number;
      quantity?: number;
      price?: number;
    },
  ) {
    return this.service.update(Number(id), body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }
}