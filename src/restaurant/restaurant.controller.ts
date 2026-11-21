
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';

import { RestaurantService } from './restaurant.service';

@Controller('restaurant')
export class RestaurantController {
  constructor(
    private readonly restaurantService: RestaurantService,
  ) {}

  // GET ALL
  @Get()
  getAll() {
    return this.restaurantService.getAll();
  }

  // GET ONE
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.restaurantService.getOne(Number(id));
  }

  // POST
  @Post()
  create(
    @Body()
    body: {
      restaurant_name: string;
      phone?: string;
      address?: string;
      status?: string;
    },
  ) {
    return this.restaurantService.create(body);
  }

  // PUT
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: {
      restaurant_name?: string;
      phone?: string;
      address?: string;
      status?: string;
    },
  ) {
    return this.restaurantService.update(Number(id), body);
  }

  // DELETE
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.restaurantService.delete(Number(id));
  }
}
