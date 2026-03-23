import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import { PrismaService } from "../../database/prisma.service";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";

const BCRYPT_ROUNDS = 12;
const ACCESS_TOKEN_TTL_SEC = 60 * 60 * 24; // 24h

@Injectable()
export class AuthService {
  constructor(
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  private getSigningSecret(): string {
    const secret = this.config.get<string>("JWT_DEV_SECRET");
    if (!secret) {
      throw new Error(
        "JWT_DEV_SECRET is required for email/password auth (token signing)",
      );
    }
    return secret;
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.raw.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException("Email already registered");
    }
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.prisma.raw.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        displayName: dto.displayName,
      },
    });
    return this.issueTokens(user.id, user.email);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.raw.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user?.passwordHash) {
      throw new UnauthorizedException("Invalid email or password");
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException("Invalid email or password");
    }
    return this.issueTokens(user.id, user.email);
  }

  private issueTokens(userId: string, email: string) {
    const secret = this.getSigningSecret();
    const accessToken = jwt.sign(
      { sub: userId, email, typ: "access" },
      secret,
      { algorithm: "HS256", expiresIn: ACCESS_TOKEN_TTL_SEC },
    );
    return {
      accessToken,
      tokenType: "Bearer" as const,
      expiresIn: ACCESS_TOKEN_TTL_SEC,
    };
  }
}
