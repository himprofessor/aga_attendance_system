import { Role } from '@prisma/client';

/** Shape attached to `req.user` by JwtStrategy after a valid access token is verified. */
export interface AuthUser {
  id: string;
  username: string;
  role: Role;
}
