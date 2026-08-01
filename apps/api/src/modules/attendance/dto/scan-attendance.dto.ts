import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ScanAttendanceDto {
  @ApiProperty({ description: 'Course id the scan is being taken for' })
  @IsString()
  @IsNotEmpty()
  courseId: string;
}
