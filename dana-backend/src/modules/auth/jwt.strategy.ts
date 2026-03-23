import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy, StrategyOptionsWithoutRequest } from "passport-jwt";
import * as jwt from "jsonwebtoken";
import * as jwksRsa from "jwks-rsa";
import { PrismaService } from "../../database/prisma.service";
import type { RequestUser } from "../../common/interfaces/request-user";

type JwtPayload = {
  sub: string;
  email?: string;
  token_use?: string;
  iss?: string;
  aud?: string | string[];
};

function envGet(
  config: ConfigService | undefined,
  key: string,
): string | undefined {
  return config?.get<string>(key) ?? process.env[key];
}

function buildJwtOptions(config: ConfigService | undefined): StrategyOptionsWithoutRequest {
  const issuer = envGet(config, "COGNITO_ISSUER");
  const devSecret = envGet(config, "JWT_DEV_SECRET");
  const cognitoAudience = envGet(config, "COGNITO_CLIENT_ID");

  const jwtFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken();

  if (issuer && devSecret) {
    const jwks = jwksRsa.passportJwtSecret({
      cache: true,
      rateLimit: true,
      jwksUri: `${issuer.replace(/\/$/, "")}/.well-known/jwks.json`,
    });
    return {
      jwtFromRequest,
      secretOrKeyProvider: (request, rawJwtToken, done) => {
        try {
          const decoded = jwt.decode(rawJwtToken, { complete: true });
          if (!decoded || typeof decoded === "string" || !decoded.header?.alg) {
            return done(new Error("Invalid token"));
          }
          if (decoded.header.alg === "HS256") {
            return done(null, devSecret);
          }
          if (decoded.header.alg === "RS256") {
            return jwks(request, rawJwtToken, done);
          }
          return done(new Error("Unsupported JWT algorithm"));
        } catch (e) {
          return done(e as Error);
        }
      },
      algorithms: ["HS256", "RS256"],
    };
  }

  if (issuer) {
    return {
      jwtFromRequest,
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksUri: `${issuer.replace(/\/$/, "")}/.well-known/jwks.json`,
      }),
      issuer,
      audience: cognitoAudience,
      algorithms: ["RS256"],
    };
  }

  if (devSecret) {
    return {
      jwtFromRequest,
      secretOrKey: devSecret,
      algorithms: ["HS256"],
    };
  }

  throw new Error(
    "Auth misconfiguration: set COGNITO_ISSUER (and COGNITO_CLIENT_ID) or JWT_DEV_SECRET",
  );
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {
    super(
      buildJwtOptions(config) as unknown as ConstructorParameters<
        typeof Strategy
      >[0],
    );
  }

  async validate(payload: JwtPayload): Promise<RequestUser> {
    if (!payload?.sub) {
      throw new UnauthorizedException("Invalid token payload");
    }

    const cognitoIssuer = envGet(this.config, "COGNITO_ISSUER");
    const cognitoAudience = envGet(this.config, "COGNITO_CLIENT_ID");

    if (cognitoIssuer && payload.iss === cognitoIssuer && cognitoAudience) {
      const aud = payload.aud;
      const audOk =
        aud === cognitoAudience ||
        (Array.isArray(aud) && aud.includes(cognitoAudience));
      if (!audOk) {
        throw new UnauthorizedException("Invalid token audience");
      }
    }

    const byId = await this.prisma.raw.user.findUnique({
      where: { id: payload.sub },
    });
    if (byId) {
      return {
        userId: byId.id,
        email: byId.email,
        isSystemAdmin: byId.isSystemAdmin,
      };
    }

    const byCognito = await this.prisma.raw.user.findUnique({
      where: { cognitoSub: payload.sub },
    });
    if (byCognito) {
      return {
        userId: byCognito.id,
        email: byCognito.email,
        isSystemAdmin: byCognito.isSystemAdmin,
      };
    }

    const email =
      payload.email ??
      `${payload.sub.replace(/[^a-zA-Z0-9]/g, "")}@users.dana.local`;

    if (cognitoIssuer && payload.iss === cognitoIssuer && payload.email) {
      const created = await this.prisma.raw.user.create({
        data: {
          email: payload.email.toLowerCase(),
          cognitoSub: payload.sub,
        },
      });
      return {
        userId: created.id,
        email: created.email,
        isSystemAdmin: created.isSystemAdmin,
      };
    }

    throw new UnauthorizedException("User not found for this token");
  }
}
