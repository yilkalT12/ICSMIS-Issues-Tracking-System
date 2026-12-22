import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class ResetPasswordDto {
  @ApiProperty({ example: 'newpassword123' })
  @IsString()
  @MinLength(6)
  password: string;
}

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Roles('SYSTEM_ADMIN', 'PROJECT_MANAGER', 'COMMISSIONER', 'TRACKING_OFFICER', 'DEVELOPER_TEAM', 'INSTITUTION_USER', 'INSTITUTION_HEAD')
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Update user' })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Delete user' })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  @Post(':id/reset-password')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Reset user password' })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  resetPassword(@Param('id') id: string, @Body() resetPasswordDto: ResetPasswordDto) {
    return this.usersService.resetPassword(id, resetPasswordDto.password);
  }

  @Post(':id/lock')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Lock user account' })
  @ApiResponse({ status: 200, description: 'User locked successfully' })
  lockUser(@Param('id') id: string) {
    return this.usersService.lockUser(id);
  }

  @Post(':id/unlock')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Unlock user account' })
  @ApiResponse({ status: 200, description: 'User unlocked successfully' })
  unlockUser(@Param('id') id: string) {
    return this.usersService.unlockUser(id);
  }

  @Get('institution/:institutionId')
  @ApiOperation({ summary: 'Get users by institution' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  findByInstitution(@Param('institutionId') institutionId: string) {
    return this.usersService.findByInstitution(institutionId);
  }

  @Get('role/:roleId')
  @ApiOperation({ summary: 'Get users by role' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  findByRole(@Param('roleId') roleId: string) {
    return this.usersService.findByRole(roleId);
  }

  @Get('roles/all')
  @Roles('SYSTEM_ADMIN', 'PROJECT_MANAGER')
  @ApiOperation({ summary: 'Get all roles' })
  @ApiResponse({ status: 200, description: 'Roles retrieved successfully' })
  findAllRoles() {
    return this.usersService.findAllRoles();
  }

  @Post('roles')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Create a new role' })
  @ApiResponse({ status: 201, description: 'Role created successfully' })
  createRole(@Body() createRoleDto: CreateRoleDto) {
    return this.usersService.createRole(createRoleDto);
  }

  @Get('roles/:id')
  @Roles('SYSTEM_ADMIN', 'PROJECT_MANAGER')
  @ApiOperation({ summary: 'Get role by ID' })
  @ApiResponse({ status: 200, description: 'Role retrieved successfully' })
  findRoleById(@Param('id') id: string) {
    return this.usersService.findRoleById(id);
  }
}
