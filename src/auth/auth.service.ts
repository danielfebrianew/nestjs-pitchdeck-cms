import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

type TokenPayload = {
  sub: string;
  email: string;
  role: Role;
};

type JwtExpiresIn = NonNullable<JwtSignOptions['expiresIn']>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    let payload: TokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(refreshToken, {
        secret: this.refreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const accessToken = await this.signAccessToken(user);

    return { accessToken };
  }

  private async issueTokens(user: User) {
    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken(user),
      this.jwtService.signAsync(this.payloadFor(user), {
        secret: this.refreshSecret(),
        expiresIn: this.expiresIn(process.env.JWT_REFRESH_EXPIRES_IN, '30d'),
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  }

  private signAccessToken(user: User): Promise<string> {
    return this.jwtService.signAsync(this.payloadFor(user), {
      secret: this.jwtSecret(),
      expiresIn: this.expiresIn(process.env.JWT_EXPIRES_IN, '7d'),
    });
  }

  private payloadFor(user: User): TokenPayload {
    return {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
  }

  private jwtSecret(): string {
    return process.env.JWT_SECRET ?? 'dev-secret';
  }

  private refreshSecret(): string {
    return process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret';
  }

  private expiresIn(
    configuredValue: string | undefined,
    fallback: JwtExpiresIn,
  ): JwtExpiresIn {
    return (configuredValue ?? fallback) as JwtExpiresIn;
  }
}
