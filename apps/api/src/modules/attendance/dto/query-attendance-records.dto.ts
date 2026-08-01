import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class QueryAttendanceRecordsDto {
  @ApiProperty({ description: 'Course to list records for' })
  @IsString()
  @IsNotEmpty()
  courseId: string;

  @ApiPropertyOptional({ example: '2026-08-01', description: 'Defaults to today' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date?: Date;
}
