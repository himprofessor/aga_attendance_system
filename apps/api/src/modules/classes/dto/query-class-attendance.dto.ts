import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class QueryClassAttendanceDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: '2026-08-01', description: 'Earliest attendance date (inclusive)' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({ example: '2026-08-31', description: 'Latest attendance date (inclusive)' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;
}
