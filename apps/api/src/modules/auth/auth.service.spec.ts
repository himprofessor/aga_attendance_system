import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Role, UserStatus } from '@prisma/client';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';

describe('AuthService', () => {
  const baseUser = {
    id: 'user-1',
    username: 'admin',
    email: 'admin@example.com',
    firstName: 'Sys',
    lastName: 'Admin',
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    passwordHash: 'hashed-password',
  };

  let prisma: any;
  let jwt: any;
  let config: any;
  let passwordService: jest.Mocked<PasswordService>;
  let service: AuthService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
    };

    jwt = {
      sign: jest.fn().mockReturnValue('signed.jwt.token'),
      verify: jest.fn(),
      decode: jest.fn().mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 }),
    };

    config = {
      get: jest.fn((key: string, def?: unknown) => def),
      getOrThrow: jest.fn((key: string) => `secret-for-${key}`),
    };

    passwordService = {
      compare: jest.fn(),
      hash: jest.fn(),
    } as unknown as jest.Mocked<PasswordService>;

    service = new AuthService(prisma, jwt, config, passwordService);
  });

  describe('login', () => {
    it('issues tokens for valid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      passwordService.compare.mockResolvedValue(true);
      prisma.user.update.mockResolvedValue(baseUser);
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.login({ username: 'admin', password: 'correct' });

      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.refreshToken).toBe('signed.jwt.token');
      expect(result.user.username).toBe('admin');
      expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
    });

    it('rejects an unknown username', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login({ username: 'ghost', password: 'x' })).rejects.toThrow(UnauthorizedException);
    });

    it('rejects a wrong password without revealing which part was wrong', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      passwordService.compare.mockResolvedValue(false);

      await expect(service.login({ username: 'admin', password: 'wrong' })).rejects.toThrow(
        'Invalid username or password',
      );
    });

    it('rejects a deactivated account', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...baseUser, status: UserStatus.INACTIVE });

      await expect(service.login({ username: 'admin', password: 'correct' })).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('rotates a valid refresh token', async () => {
      jwt.verify.mockReturnValue({ sub: baseUser.id });
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        userId: baseUser.id,
        revokedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
      });
      prisma.user.findUnique.mockResolvedValue(baseUser);
      prisma.refreshToken.update.mockResolvedValue({});
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.refresh('some.refresh.token');

      expect(result.accessToken).toBe('signed.jwt.token');
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('rejects a token that fails signature/expiry verification', async () => {
      jwt.verify.mockImplementation(() => {
        throw new Error('bad token');
      });

      await expect(service.refresh('garbage')).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an already-revoked refresh token (reuse detection)', async () => {
      jwt.verify.mockReturnValue({ sub: baseUser.id });
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        userId: baseUser.id,
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
      });

      await expect(service.refresh('reused.token')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('password reset', () => {
    it('silently no-ops when the email is not registered', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.requestPasswordReset('nobody@example.com')).resolves.toBeUndefined();
      expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    });

    it('creates a reset token for a registered active user', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      prisma.passwordResetToken.create.mockResolvedValue({});

      await service.requestPasswordReset(baseUser.email);

      expect(prisma.passwordResetToken.create).toHaveBeenCalledTimes(1);
    });

    it('rejects confirming with an invalid/expired token', async () => {
      prisma.passwordResetToken.findUnique.mockResolvedValue(null);

      await expect(service.confirmPasswordReset('bad-token', 'NewPass@123')).rejects.toThrow(BadRequestException);
    });

    it('resets the password and revokes existing sessions on success', async () => {
      prisma.passwordResetToken.findUnique.mockResolvedValue({
        id: 'prt-1',
        userId: baseUser.id,
        usedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
      });
      passwordService.hash.mockResolvedValue('new-hashed-password');

      await service.confirmPasswordReset('good-token', 'NewPass@123');

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });
});
