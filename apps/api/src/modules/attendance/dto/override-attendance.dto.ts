import { ApiProperty } from '@nestjs/swagger';
import { AttendanceStatus } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class OverrideAttendanceDto {
  @ApiProperty({ enum: AttendanceStatus })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @ApiProperty({ example: 'Student had an approved medical leave', description: 'Required justification, kept in the audit trail' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}
