import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { USER_ROLES, type UserRole } from '@sap/types';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  AUTH_TOKEN_VERIFIER,
  type AuthenticatedActor,
  type AuthTokenVerifierPort,
} from './evaluation.types.js';

export const ROLES_METADATA_KEY = 'sap:required_roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_METADATA_KEY, roles);

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthenticatedActor;
}

const APPROVED_ROLE_SET = new Set<string>(USER_ROLES);

/**
 * Production Keycloak OIDC / JWKS token verifier.
 * Validates signature (no `alg: none`), issuer, audience/azp, expiry, nbf, and subject.
 *
 * Temporary adapter inside Team H until Team B publishes the shared AuthGuard.
 */
@Injectable()
export class KeycloakJwtVerifier implements AuthTokenVerifierPort {
  private jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

  private getJwks(): ReturnType<typeof createRemoteJWKSet> {
    const jwksUri = process.env.KEYCLOAK_JWKS_URI;
    if (!jwksUri) {
      throw new UnauthorizedException('Authentication service is not configured.');
    }
    if (!this.jwks) {
      this.jwks = createRemoteJWKSet(new URL(jwksUri));
    }
    return this.jwks;
  }

  async verifyBearerToken(token: string): Promise<AuthenticatedActor> {
    const issuer = process.env.KEYCLOAK_ISSUER_URL;
    const audience = process.env.KEYCLOAK_AUDIENCE;
    if (!issuer || !audience) {
      throw new UnauthorizedException('Authentication service is not configured.');
    }

    try {
      const { payload } = await jwtVerify(token, this.getJwks(), {
        issuer,
        audience,
        algorithms: ['RS256', 'RS384', 'RS512', 'ES256', 'ES384'],
        clockTolerance: 30,
      });

      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new UnauthorizedException('Invalid token subject.');
      }

      const realmAccess = payload.realm_access as { roles?: unknown } | undefined;
      const rawRoles = Array.isArray(realmAccess?.roles) ? realmAccess.roles : [];
      const roles = rawRoles
        .filter((role): role is string => typeof role === 'string')
        .map((role) => role.toUpperCase())
        .filter((role): role is UserRole => APPROVED_ROLE_SET.has(role));

      const nameClaim = typeof payload.name === 'string' ? payload.name : undefined;

      return {
        sub: payload.sub,
        roles,
        ...(nameClaim !== undefined ? { displayName: nameClaim } : {}),
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }
  }
}

/**
 * Default-deny authentication guard expecting `Authorization: Bearer <JWT>`.
 */
@Injectable()
export class EvaluationAuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_TOKEN_VERIFIER)
    private readonly tokenVerifier: AuthTokenVerifierPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;
    const headerValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;

    if (!headerValue || !headerValue.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication required.');
    }

    const token = headerValue.slice('Bearer '.length).trim();
    if (token.length === 0) {
      throw new UnauthorizedException('Authentication required.');
    }

    request.user = await this.tokenVerifier.verifyBearerToken(token);
    return true;
  }
}

/**
 * Default-deny RBAC guard enforcing approved roles (`ADMIN`, `TEACHER`).
 * Explicitly blocks `STUDENT` and users without required roles (`403 Forbidden`).
 */
@Injectable()
export class EvaluationRolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Default-deny if route omits explicit @Roles(...) metadata.
    if (!requiredRoles || requiredRoles.length === 0) {
      throw new ForbiddenException('Access denied.');
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    const hasRole = user.roles.some((role) => requiredRoles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException('Insufficient permissions for evaluation resources.');
    }

    return true;
  }
}
