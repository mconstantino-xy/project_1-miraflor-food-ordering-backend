import {
  Controller, Get, Post, Put, Delete, Body, Param,
  UseGuards, Req,
} from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('delivery')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DeliveryController {
  constructor(private readonly service: DeliveryService) {}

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
    delivery_address: string;
  }, @Req() req: any) {
    return this.service.create(body, req.user.userId);
  }

  @Put(':id')
  @Roles('admin')
  update(@Param('id') id: string, @Body() body: {
    delivery_status?: string;
  }) {
    return this.service.update(Number(id), body);
  }

  @Delete(':id')
  @Roles('admin')
  delete(@Param('id') id: string) {
    return this.service.delete(Number(id));
  }
}