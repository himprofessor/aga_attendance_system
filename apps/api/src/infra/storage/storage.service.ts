import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/**
 * Local-disk file storage. The upload root is a Docker volume in
 * production (see Phase 10 compose file) so files survive container
 * restarts. Swappable for an S3-backed implementation later without
 * touching callers, since they only ever see opaque storage keys.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly root: string;

  constructor(private readonly config: ConfigService) {
    this.root = this.config.get<string>('UPLOAD_DIR', 'uploads');
  }

  async save(buffer: Buffer, subdir: string, extension: string): Promise<string> {
    const key = `${subdir}/${randomUUID()}.${extension.replace(/^\./, '')}`;
    const absolutePath = join(this.root, key);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, buffer);
    return key;
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(join(this.root, key));
    } catch (error) {
      // Best-effort: a missing file on disk shouldn't block a DB delete.
      this.logger.warn(`Failed to delete stored file "${key}": ${(error as Error).message}`);
    }
  }

  absolutePath(key: string): string {
    return join(this.root, key);
  }
}
