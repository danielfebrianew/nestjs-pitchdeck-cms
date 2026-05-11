import { IsIn, IsOptional, IsString } from 'class-validator';

const supportedContentTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

export class ImageUploadUrlDto {
  @IsIn(supportedContentTypes)
  @IsOptional()
  contentType?: (typeof supportedContentTypes)[number];

  @IsString()
  @IsOptional()
  fileName?: string;
}
