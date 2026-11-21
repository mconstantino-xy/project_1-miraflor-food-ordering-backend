import {
  Controller, Get, Post, Put, Delete, Body, Param,
} from '@nestjs/common';
import { FoodItemService } from './food-item.service';

@Controller('food-item')
export class FoodItemController {
  constructor(private readonly service: FoodItemService) {}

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
      restaurant_id: number;
      category_id: number;
      food_name: string;
      description?: string;
      price: number;
      availability?: string;
    },
  ) {
    return this.service.create(body);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: {
      restaurant_id?: number;
      category_id?: number;
      food_name?: string;
      description?: string;
      price?: number;
      availability?: string;
    },
  ) {
    return this.service.update(Number(id), body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }
}