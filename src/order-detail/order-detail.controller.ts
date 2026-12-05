import {
  Controller, Get, Post, Put, Delete, Body, Param,
  UseGuards, Req,
} from '@nestjs/common';
import { OrderDetailService } from './order-detail.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('order-detail')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrderDetailController {
  constructor(private readonly service: OrderDetailService) {}

  @Get()
  getAll(@Req() req: any) {
    return this.service.getAll(req.user.userId, req.user.role);
  }

  @Get(':id')
  getOne(@Param('id') id: string, @Req() req: any) {
    return this.service.getOne(
      Number(id), req.user.userId, req.user.role,
    );
  }

  @Post()
  create(@Body() body: {
    order_id: number;
    food_item_id: number;
    quantity: number;
  }, @Req() req: any) {
    return this.service.create(body, req.user.userId);
  }

  @Put(':id')
  @Roles('admin')
  update(@Param('id') id: string, @Body() body: {
    quantity?: number;
  }) {
    return this.service.update(Number(id), body);
  }

  @Delete(':id')
  @Roles('admin')
  delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }
}