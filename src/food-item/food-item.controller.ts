
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';

import { FoodItemService } from './food-item.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('food-item')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FoodItemController {
  constructor(private readonly service: FoodItemService) {}

  // Customer and Admin can view menu
  @Get()
  getAll() {
    return this.service.getAll();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.getOne(Number(id));
  }

  // Admin only
  @Post()
  @Roles('admin')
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

  // Admin only
  @Put(':id')
  @Roles('admin')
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

  // Admin only
  @Delete(':id')
  @Roles('admin')
  delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }
}