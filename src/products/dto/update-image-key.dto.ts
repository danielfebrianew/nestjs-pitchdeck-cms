import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class UpdateImageKeyDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^products\/[\w./-]+$/, {
    message: 'key must point to the products/ folder',
  })
  key!: string;
}
