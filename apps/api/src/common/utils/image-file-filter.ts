import { BadRequestException } from '@nestjs/common';
import type { Request } from 'express';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

type MulterFileFilterCallback = (error: Error | null, acceptFile: boolean) => void;

export function imageFileFilter(_req: Request, file: Express.Multer.File, callback: MulterFileFilterCallback) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    callback(new BadRequestException('Only JPEG, PNG, or WEBP images are allowed'), false);
    return;
  }
  callback(null, true);
}

export function extensionForMimeType(mimetype: string): string {
  switch (mimetype) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Verifies the file's actual magic bytes. The Multer fileFilter only sees the
 * client-declared mimetype, which is attacker-controlled - this check inspects
 * the real content before it is stored or forwarded to the AI service.
 * Returns the detected type, or null if it is not a supported image format.
 */
export function sniffImageType(buffer: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}
