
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

import { CategoryService } from './category.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('category')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CategoryController {
  constructor(private readonly service: CategoryService) {}

  // Customer and Admin can view categories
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
  create(@Body() body: { category_name: string; description?: string }) {
    return this.service.create(body);
  }

  // Admin only
  @Put(':id')
  @Roles('admin')
  update(
    @Param('id') id: string,
    @Body() body: { category_name?: string; description?: string },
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
