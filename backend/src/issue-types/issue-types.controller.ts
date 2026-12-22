import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { IssueTypesService } from './issue-types.service';
import { CreateIssueTypeDto } from './dto/create-issue-type.dto';
import { UpdateIssueTypeDto } from './dto/update-issue-type.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Issue Types')
@ApiBearerAuth()
@Controller('issue-types')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IssueTypesController {
  constructor(private readonly issueTypesService: IssueTypesService) {}

  @Post()
  @Roles('SYSTEM_ADMIN', 'PROJECT_MANAGER')
  @ApiOperation({ summary: 'Create a new issue type' })
  @ApiResponse({ status: 201, description: 'Issue type created successfully' })
  create(@Body() createIssueTypeDto: CreateIssueTypeDto) {
    return this.issueTypesService.create(createIssueTypeDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all issue types' })
  @ApiResponse({ status: 200, description: 'Issue types retrieved successfully' })
  findAll() {
    return this.issueTypesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get issue type by ID' })
  @ApiResponse({ status: 200, description: 'Issue type retrieved successfully' })
  findOne(@Param('id') id: string) {
    return this.issueTypesService.findOne(id);
  }

  @Patch(':id')
  @Roles('SYSTEM_ADMIN', 'PROJECT_MANAGER')
  @ApiOperation({ summary: 'Update issue type' })
  @ApiResponse({ status: 200, description: 'Issue type updated successfully' })
  update(@Param('id') id: string, @Body() updateIssueTypeDto: UpdateIssueTypeDto) {
    return this.issueTypesService.update(id, updateIssueTypeDto);
  }

  @Delete(':id')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Delete issue type' })
  @ApiResponse({ status: 200, description: 'Issue type deleted successfully' })
  remove(@Param('id') id: string) {
    return this.issueTypesService.remove(id);
  }
}
