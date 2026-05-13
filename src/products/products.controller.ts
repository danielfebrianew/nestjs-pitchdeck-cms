import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

type UploadedImage = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
};
import { CreateProductDto } from './dto/create-product.dto';
import { ImageUploadUrlDto } from './dto/image-upload-url.dto';
import { UpdateImageKeyDto } from './dto/update-image-key.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }

  @Post(':id/image-upload-url')
  createImageUploadUrl(
    @Param('id') id: string,
    @Body() dto: ImageUploadUrlDto = {},
  ) {
    return this.productsService.createImageUploadUrl(id, dto);
  }

  @Put(':id/image-key')
  updateImageKey(@Param('id') id: string, @Body() dto: UpdateImageKeyDto) {
    return this.productsService.updateImageKey(id, dto);
  }

  @Post(':id/image')
  @UseInterceptors(FileInterceptor('file'))
  uploadImage(
    @Param('id') id: string,
    @UploadedFile() file: UploadedImage,
  ) {
    return this.productsService.uploadImage(id, file);
  }
}
