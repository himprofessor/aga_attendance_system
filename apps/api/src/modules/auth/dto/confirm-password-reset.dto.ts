import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { IsAppPassword } from '../../../common/validators/is-app-password.decorator';

export class ConfirmPasswordResetDto {
  @ApiProperty({ description: 'Opaque token issued by /auth/password-reset/request' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsAppPassword()
  newPassword: string;
}
