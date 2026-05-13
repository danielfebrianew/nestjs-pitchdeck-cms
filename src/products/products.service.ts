import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Product } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ImageUploadUrlDto } from './dto/image-upload-url.dto';
import { UpdateImageKeyDto } from './dto/update-image-key.dto';
import { UpdateProductDto } from './dto/update-product.dto';

type ProductResponse = Omit<Product, 'imageKey'> & {
  imageUrl: string | null;
};

@Injectable()
export class ProductsService {
  private readonly uploadUrlExpiresIn = 300;

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
  ) {}

  async findAll() {
    const products = await this.prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return {
      source: 'nestjs',
      products: products.map((product) => this.toResponse(product)),
      total: products.length,
    };
  }

  async findOne(id: string): Promise<ProductResponse> {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.toResponse(product);
  }

  async create(dto: CreateProductDto): Promise<ProductResponse> {
    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        vintage: dto.vintage,
        region: dto.region,
        varietal: dto.varietal,
        stock: dto.stock ?? 0,
      },
    });

    return this.toResponse(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductResponse> {
    await this.ensureProductExists(id);

    const product = await this.prisma.product.update({
      where: { id },
      data: dto,
    });

    return this.toResponse(product);
  }

  async remove(id: string): Promise<ProductResponse> {
    await this.ensureProductExists(id);

    const product = await this.prisma.product.delete({ where: { id } });
    return this.toResponse(product);
  }

  async createImageUploadUrl(id: string, dto: ImageUploadUrlDto) {
    await this.ensureProductExists(id);

    const contentType = dto.contentType ?? 'image/jpeg';
    const extension = this.extensionForContentType(contentType);
    const key = `products/${id}-${Date.now()}.${extension}`;
    const uploadUrl = await this.s3Service.createPresignedPutUrl(
      key,
      contentType,
      this.uploadUrlExpiresIn,
    );

    return {
      uploadUrl,
      key,
      expiresIn: this.uploadUrlExpiresIn,
    };
  }

  async uploadImage(
    id: string,
    file: { buffer: Buffer; mimetype: string; originalname: string },
  ): Promise<ProductResponse> {
    await this.ensureProductExists(id);

    if (!file?.buffer) {
      throw new BadRequestException('File is required');
    }

    const extension = this.extensionForContentType(file.mimetype);
    const key = `products/${id}-${Date.now()}.${extension}`;

    await this.s3Service.uploadBuffer(key, file.buffer, file.mimetype);

    const product = await this.prisma.product.update({
      where: { id },
      data: { imageKey: key },
    });

    return this.toResponse(product);
  }

  async updateImageKey(
    id: string,
    dto: UpdateImageKeyDto,
  ): Promise<ProductResponse> {
    await this.ensureProductExists(id);

    const product = await this.prisma.product.update({
      where: { id },
      data: { imageKey: dto.key },
    });

    return this.toResponse(product);
  }

  private async ensureProductExists(id: string): Promise<void> {
    const exists = await this.prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException('Product not found');
    }
  }

  private toResponse(product: Product): ProductResponse {
    const { imageKey, ...rest } = product;
    return {
      ...rest,
      imageUrl: this.s3Service.getPublicUrl(imageKey),
    };
  }

  private extensionForContentType(contentType: string): string {
    switch (contentType) {
      case 'image/jpeg':
        return 'jpg';
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      default:
        throw new BadRequestException('Unsupported image content type');
    }
  }
}
