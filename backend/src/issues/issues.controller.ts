import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { IssuesService } from './issues.service';
import { CreateIssueDto } from './dto/create-issue.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { IssueQueryDto } from './dto/issue-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { IssueStatus } from '@prisma/client';

@ApiTags('Issues')
@ApiBearerAuth()
@Controller('issues')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IssuesController {
  constructor(private readonly issuesService: IssuesService) {}

  @Post()
  @Roles('INSTITUTION_USER', 'SYSTEM_ADMIN', 'PROJECT_MANAGER', 'DEVELOPER_TEAM')
  @ApiOperation({ summary: 'Create a new issue' })
  @ApiResponse({ status: 201, description: 'Issue created successfully' })
  create(@Body() createIssueDto: CreateIssueDto, @Request() req) {
    return this.issuesService.create(createIssueDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all issues with filters' })
  @ApiResponse({ status: 200, description: 'Issues retrieved successfully' })
  findAll(@Query() query: IssueQueryDto, @Request() req) {
    return this.issuesService.findAll(query, req.user.id, req.user.role);
  }

  @Get('dashboard/stats')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard stats retrieved' })
  getDashboardStats(@Request() req) {
    return this.issuesService.getDashboardStats(req.user.id, req.user.role);
  }

  @Get('dashboard/commissioner')
  @Roles('COMMISSIONER', 'PROJECT_MANAGER')
  @ApiOperation({ summary: 'Get Commissioner dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Commissioner dashboard stats retrieved' })
  getCommissionerDashboard() {
    return this.issuesService.getCommissionerDashboard();
  }

  @Get('overdue')
  @Roles('TRACKING_OFFICER', 'PROJECT_MANAGER', 'COMMISSIONER')
  @ApiOperation({ summary: 'Get overdue issues' })
  @ApiResponse({ status: 200, description: 'Overdue issues retrieved' })
  findOverdue(@Request() req) {
    return this.issuesService.findOverdue(req.user.id, req.user.role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get issue by ID' })
  @ApiResponse({ status: 200, description: 'Issue retrieved successfully' })
  findOne(@Param('id') id: string, @Request() req) {
    return this.issuesService.findOne(id, req.user.id, req.user.role);
  }

  @Patch(':id')
  @Roles('TRACKING_OFFICER', 'PROJECT_MANAGER', 'CUSTOMER_TEAM')
  @ApiOperation({ summary: 'Update issue' })
  @ApiResponse({ status: 200, description: 'Issue updated successfully' })
  update(@Param('id') id: string, @Body() updateIssueDto: UpdateIssueDto, @Request() req) {
    return this.issuesService.update(id, updateIssueDto, req.user.id);
  }

  @Delete(':id')
  @Roles('SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Delete issue' })
  @ApiResponse({ status: 200, description: 'Issue deleted successfully' })
  remove(@Param('id') id: string, @Request() req) {
    return this.issuesService.remove(id, req.user.id);
  }

  @Get('institution/:institutionId')
  @ApiOperation({ summary: 'Get issues by institution' })
  @ApiResponse({ status: 200, description: 'Issues retrieved successfully' })
  findByInstitution(@Param('institutionId') institutionId: string, @Request() req) {
    return this.issuesService.findByInstitution(institutionId, req.user.id, req.user.role);
  }

  @Get('status/:status')
  @ApiOperation({ summary: 'Get issues by status' })
  @ApiResponse({ status: 200, description: 'Issues retrieved successfully' })
  findByStatus(@Param('status') status: IssueStatus, @Request() req) {
    return this.issuesService.findByStatus(status, req.user.id, req.user.role);
  }

  @Post(':id/send-to-developer')
  @Roles('TRACKING_OFFICER', 'PROJECT_MANAGER')
  @ApiOperation({ summary: 'Send issue to developer team' })
  @ApiResponse({ status: 200, description: 'Issue sent to developer team' })
  sendToDeveloperTeam(@Param('id') id: string, @Body() body: { additionalInfo?: string }, @Request() req) {
    return this.issuesService.sendToDeveloperTeam(id, req.user.id, body.additionalInfo);
  }

  @Post(':id/start-task')
  @Roles('DEVELOPER_TEAM', 'TRACKING_OFFICER')
  @ApiOperation({ summary: 'Start task on assigned issue' })
  @ApiResponse({ status: 200, description: 'Task started successfully' })
  startTask(@Param('id') id: string, @Body() body: { taskDetails?: string }, @Request() req) {
    return this.issuesService.startTask(id, req.user.id, body.taskDetails);
  }

  @Post(':id/finish-task')
  @Roles('DEVELOPER_TEAM', 'TRACKING_OFFICER')
  @ApiOperation({ summary: 'Finish task and send to project manager for verification' })
  @ApiResponse({ status: 200, description: 'Task finished successfully' })
  finishTask(@Param('id') id: string, @Body() body: { completionNotes?: string; actualHours?: number }, @Request() req) {
    return this.issuesService.finishTask(id, req.user.id, body.completionNotes, body.actualHours);
  }

  @Post(':id/verify')
  @Roles('PROJECT_MANAGER', 'INSTITUTION_USER', 'SYSTEM_ADMIN')
  @ApiOperation({ summary: 'Verify completed issue (accept or reject)' })
  @ApiResponse({ status: 200, description: 'Issue verified successfully' })
  verifyIssue(@Param('id') id: string, @Body() body: { verificationNotes?: string; isAccepted?: boolean }, @Request() req) {
    return this.issuesService.verifyIssue(id, req.user.id, req.user.role, body.verificationNotes, body.isAccepted);
  }

  @Get('performance/dashboard')
  @ApiOperation({ summary: 'Get performance dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Performance dashboard retrieved' })
  getPerformanceDashboard(@Request() req) {
    return this.issuesService.getPerformanceDashboard(req.user.id, req.user.role);
  }
}
