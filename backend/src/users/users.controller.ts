import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateRoleDto } from './dto/update-role.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import type { JwtUser } from '../common/roles';

@ApiTags('Users (Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Admin')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiQuery({ name: 'role', required: false })
  @ApiQuery({ name: 'q', required: false, description: 'ad/email arama' })
  findAll(@Query('role') role?: string, @Query('q') q?: string) {
    return this.usersService.findAll({ role, q });
  }

  // ÖNEMLİ: Bu uç, ':id' ucundan ÖNCE durmalı
  @Get('deleted')
  @ApiOperation({ summary: 'Soft delete yapılmış kullanıcılar' })
  findAllDeleted() {
    return this.usersService.findAllDeleted();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id/role')
  updateRole(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.usersService.updateRole(id, dto.role, user.sub);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Silinmiş kullanıcıyı geri getir' })
  restore(@Param('id') id: string) {
    return this.usersService.restore(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete (deletedAt doldurulur)' })
  softDelete(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.usersService.softDelete(id, user.sub);
  }

  @Delete(':id/hard')
  @ApiOperation({ summary: 'Hard delete: kalıcı silme (sadece Admin)' })
  hardDelete(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.usersService.hardDelete(id, user.sub);
  }
}
