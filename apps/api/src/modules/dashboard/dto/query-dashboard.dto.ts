import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsOptional, Max, Min } from 'class-validator';

export class QueryYearDto {
  @ApiPropertyOptional({ example: 2026, description: 'Defaults to the current year' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;
}

export class QueryRangeDto {
  @ApiPropertyOptional({ example: '2026-08-01', description: 'Defaults to the first day of the current month' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({ example: '2026-08-31', description: 'Defaults to today' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;
}
