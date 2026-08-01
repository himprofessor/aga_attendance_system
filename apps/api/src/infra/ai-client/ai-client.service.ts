import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RecognizeCandidate, RecognizeFaceResult, RegisterFaceResult } from './ai-client.types';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Typed client for the internal-only Python AI service (see Phase 6). This
 * is the ONLY place in the NestJS codebase that talks to it - callers never
 * see raw HTTP details.
 */
@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);

  constructor(private readonly config: ConfigService) {}

  private get baseUrl(): string {
    return this.config.getOrThrow<string>('AI_SERVICE_URL');
  }

  private get internalToken(): string {
    return this.config.getOrThrow<string>('AI_SERVICE_INTERNAL_TOKEN');
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Token': this.internalToken,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        this.logger.error(`AI service ${path} returned ${response.status}: ${text}`);
        throw new ServiceUnavailableException('Face recognition service is unavailable');
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      this.logger.error(`AI service ${path} call failed: ${(error as Error).message}`);
      throw new ServiceUnavailableException('Face recognition service is unavailable');
    } finally {
      clearTimeout(timeout);
    }
  }

  registerFace(imageBuffer: Buffer): Promise<RegisterFaceResult> {
    return this.post<RegisterFaceResult>('/internal/faces/register', {
      image: imageBuffer.toString('base64'),
    });
  }

  recognizeFace(imageBuffer: Buffer, candidates: RecognizeCandidate[]): Promise<RecognizeFaceResult> {
    return this.post<RecognizeFaceResult>('/internal/faces/recognize', {
      image: imageBuffer.toString('base64'),
      candidates,
    });
  }
}
