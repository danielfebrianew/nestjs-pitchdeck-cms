import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { S3Module } from './s3/s3.module';

@Module({
  imports: [PrismaModule, S3Module, ProductsModule, AuthModule],
})
export class AppModule {}
