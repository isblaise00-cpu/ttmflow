import {
  Controller, Get, Patch, Post, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { IsString, IsArray, IsOptional, MinLength, IsEnum } from 'class-validator';
import { UserRole } from '@prisma/client';

class UpdateRoleDto {
  @IsEnum(UserRole)
  role: UserRole;
}

class ResetPasswordDto {
  @IsString()
  @MinLength(8)
  newPassword: string;
}

class UpdateUserCommitteesDto {
  @IsArray()
  @IsString({ each: true })
  committeeIds: string[];
}

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  // ── USERS ──────────────────────────────────────────────────────────────

  @Get('users')
  @ApiOperation({ summary: 'Lister tous les utilisateurs' })
  listUsers() {
    return this.adminService.listUsers();
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Changer le rôle d\'un utilisateur' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.adminService.updateUserRole(id, dto.role);
  }

  @Patch('users/:id/toggle-active')
  @ApiOperation({ summary: 'Bloquer / débloquer un utilisateur' })
  toggleActive(@Param('id') id: string) {
    return this.adminService.toggleUserActive(id);
  }

  @Post('users/:id/reset-password')
  @ApiOperation({ summary: 'Réinitialiser le mot de passe' })
  resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto) {
    return this.adminService.resetPassword(id, dto.newPassword);
  }

  @Patch('users/:id/committees')
  @ApiOperation({ summary: 'Mettre à jour les comités d\'un utilisateur (multi-comités)' })
  updateUserCommittees(@Param('id') id: string, @Body() dto: UpdateUserCommitteesDto) {
    return this.adminService.updateUserCommittees(id, dto.committeeIds);
  }

  // ── COMMITTEES ──────────────────────────────────────────────────────────

  @Get('committees')
  @ApiOperation({ summary: 'Lister tous les comités avec leurs membres' })
  listCommittees() {
    return this.adminService.listCommittees();
  }

  @Get('committees/users')
  @ApiOperation({ summary: 'Lister les utilisateurs avec leurs appartenances aux comités' })
  listUsersForCommittees() {
    return this.adminService.listUsersForCommittees();
  }

  // ── AUDIT LOGS ──────────────────────────────────────────────────────────

  @Get('audit')
  @ApiOperation({ summary: 'Consulter les logs d\'audit' })
  listAudit(
    @Query('userId') userId?: string,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.listAuditLogs({
      userId,
      entityType,
      entityId,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }
}
