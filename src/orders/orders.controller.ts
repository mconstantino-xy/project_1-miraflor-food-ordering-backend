import {
  Controller, Get, Post, Put, Delete, Body, Param,
  UseGuards, Req,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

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
  create(
    @Body() body: { restaurant_id: number },
    @Req() req: any,
  ) {
    return this.service.create(body, req.user.userId);
  }

  @Put(':id')
  @Roles('admin')
  update(@Param('id') id: string, @Body() body: {
    user_id?: number;
    restaurant_id?: number;
    total_amount?: number;
    order_status?: string;
  }) {
    return this.service.update(Number(id), body);
  }

  @Delete(':id')
  @Roles('admin')
  delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }
}