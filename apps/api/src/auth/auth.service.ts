import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private auditService: AuditService,
  ) {}

  async register(dto: RegisterDto, ipAddress?: string) {
    // Vérifier si l'email existe déjà
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Un compte avec cet email existe déjà');
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // Créer l'utilisateur
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        fullName: `${dto.firstName} ${dto.lastName}`,
        department: dto.department,
        function: dto.function,
        n1Name: dto.n1Name,
        n1Email: dto.n1Email,
      },
    });

    // Logger l'action
    await this.auditService.log({
      userId: user.id,
      action: 'REGISTER',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    return { user: this.sanitizeUser({ ...user, committeeMemberships: [] }), tokens };
  }

  async login(dto: LoginDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        committeeMemberships: { include: { committee: { select: { type: true } } } },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    // Mettre à jour la dernière connexion
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditService.log({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    return { user: this.sanitizeUser(user), tokens };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user || !user.isActive) {
        throw new UnauthorizedException('Token invalide');
      }

      return this.generateTokens(user.id, user.email, user.role);
    } catch {
      throw new UnauthorizedException('Token de rafraîchissement invalide ou expiré');
    }
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        fullName: true,
        function: true,
        department: true,
        n1Name: true,
        n1Email: true,
        avatarUrl: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        committeeMemberships: { include: { committee: { select: { type: true } } } },
      },
    });
    if (!user) throw new UnauthorizedException('Utilisateur non trouvé');
    const { committeeMemberships, ...rest } = user;
    return { ...rest, committeeTypes: committeeMemberships.map((m) => m.committee.type) };
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };

    // On passe par jwt.sign sans expiresIn typé strictement pour éviter les conflits ms/StringValue
    const sign = (secret: string, expiresIn: string) =>
      this.jwtService.signAsync(payload, { secret, expiresIn } as object);

    const [accessToken, refreshToken] = await Promise.all([
      sign(
        this.configService.get<string>('JWT_SECRET') || 'fallback-secret',
        this.configService.get<string>('JWT_EXPIRES_IN') || '15m',
      ),
      sign(
        this.configService.get<string>('JWT_REFRESH_SECRET') || 'fallback-refresh-secret',
        this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: {
    id: string; email: string; firstName: string; lastName: string; fullName: string;
    department: string; role: string; avatarUrl: string | null;
    committeeMemberships?: { committee: { type: string } }[];
  }) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      department: user.department,
      role: user.role,
      avatarUrl: user.avatarUrl,
      committeeTypes: user.committeeMemberships?.map((m) => m.committee.type) ?? [],
    };
  }
}
