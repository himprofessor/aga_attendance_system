import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RequestPasswordResetDto {
  @ApiProperty({ example: 'admin@aga-institute.edu.kh' })
  @IsEmail()
  email: string;
}
