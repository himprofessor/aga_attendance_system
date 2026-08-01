import { Type, plainToInstance } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, validateSync } from 'class-validator';

enum NodeEnv {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsIn([NodeEnv.Development, NodeEnv.Production, NodeEnv.Test])
  @IsOptional()
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  @IsOptional()
  PORT = 3001;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_SECRET: string;

  @IsString()
  @IsOptional()
  JWT_ACCESS_EXPIRES_IN = '15m';

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_SECRET: string;

  @IsString()
  @IsOptional()
  JWT_REFRESH_EXPIRES_IN = '7d';

  @IsString()
  @IsOptional()
  CORS_ORIGIN = 'http://localhost:3000';

  @IsString()
  @IsOptional()
  AI_SERVICE_URL = 'http://ai-service:8000';

  @IsString()
  @IsOptional()
  AI_SERVICE_INTERNAL_TOKEN = '';

  @IsString()
  @IsOptional()
  UPLOAD_DIR = 'uploads';

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  @IsOptional()
  ATTENDANCE_GRACE_MINUTES = 10;

  @Type(() => Boolean)
  @IsOptional()
  SWAGGER_ENABLED?: boolean;
}

/**
 * Fails fast on boot if required env vars are missing/malformed, instead of
 * surfacing confusing errors later at request time.
 */
export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    throw new Error(`Config validation failed:\n${errors.toString()}`);
  }

  // Production-only hardening: refuse to boot with weak or shared JWT secrets,
  // so a copy-pasted dev .env can never reach production silently.
  if (validated.NODE_ENV === NodeEnv.Production) {
    if (validated.JWT_ACCESS_SECRET.length < 32 || validated.JWT_REFRESH_SECRET.length < 32) {
      throw new Error('Config validation failed: JWT secrets must be at least 32 characters in production');
    }
    if (validated.JWT_ACCESS_SECRET === validated.JWT_REFRESH_SECRET) {
      throw new Error('Config validation failed: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
    }
    if (!validated.AI_SERVICE_INTERNAL_TOKEN || validated.AI_SERVICE_INTERNAL_TOKEN.length < 16) {
      throw new Error('Config validation failed: AI_SERVICE_INTERNAL_TOKEN must be at least 16 characters in production');
    }
  }

  return validated;
}
