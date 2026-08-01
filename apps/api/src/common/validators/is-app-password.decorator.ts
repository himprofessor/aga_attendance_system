import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsStrongPassword } from 'class-validator';

/**
 * Password policy matches the "Sign Up user" wireframe checklist:
 * at least 8 characters, at least one digit, at least one special character.
 * Case is not required, per the wireframe's own checklist text.
 */
export function IsAppPassword() {
  return applyDecorators(
    ApiProperty({
      example: 'Str0ng@Pass',
      description: 'Min 8 characters, at least 1 digit, at least 1 special character',
    }),
    IsStrongPassword({
      minLength: 8,
      minLowercase: 0,
      minUppercase: 0,
      minNumbers: 1,
      minSymbols: 1,
    }),
  );
}
