import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIssueDto } from './dto/create-issue.dto';
import { UpdateIssueDto } from './dto/update-issue.dto';
import { IssueQueryDto } from './dto/issue-query.dto';
import { IssueStatus, DevelopmentStatus, IssuePriority } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class IssuesService {
  constructor(private prisma: PrismaService) {}

  async create(createIssueDto: CreateIssueDto, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { institution: true, department: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const trackingNumber = await this.generateTrackingNumber();

    const issue = await this.prisma.issue.create({
      data: {
        title: createIssueDto.title,
        description: createIssueDto.description,
        expectedResult: createIssueDto.expectedResult,
        actualResult: createIssueDto.actualResult,
        priority: createIssueDto.priority,
        contactName: createIssueDto.contactName,
        contactEmail: createIssueDto.contactEmail,
        contactPhone: createIssueDto.contactPhone,
        expectedCompletionDate: createIssueDto.expectedCompletionDate ? new Date(createIssueDto.expectedCompletionDate) : null,
        organizationName: createIssueDto.organizationName,
        trackingNumber,
        status: IssueStatus.SUBMITTED,
        developmentStatus: DevelopmentStatus.NOT_STARTED,
        isDraft: false,
        institution: {
          connect: { id: user.institutionId },
        },
        ...(user.departmentId && {
          department: {
            connect: { id: user.departmentId },
          },
        }),
        submittedBy: {
          connect: { id: userId },
        },
        module: {
          connect: { id: createIssueDto.moduleId },
        },
        issueType: {
          connect: { id: createIssueDto.issueTypeId },
        },
        ...(createIssueDto.categoryId && {
          category: {
            connect: { id: createIssueDto.categoryId },
          },
        }),
        ...(createIssueDto.projectManagerId && {
          projectManager: {
            connect: { id: createIssueDto.projectManagerId },
          },
        }),
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        projectManager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    await this.createStatusHistory(issue.id, null, IssueStatus.SUBMITTED, userId, 'Issue submitted');
    await this.createActivityLog(issue.id, userId, 'ISSUE_CREATED', 'Issue', issue.id, null, issue);

    return issue;
  }

  async createDraft(createIssueDto: CreateIssueDto, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { institution: true, department: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const trackingNumber = await this.generateTrackingNumber();

    const issue = await this.prisma.issue.create({
      data: {
        ...createIssueDto,
        trackingNumber,
        submittedById: userId,
        institutionId: user.institutionId,
        departmentId: user.departmentId,
        status: IssueStatus.DRAFT,
        developmentStatus: DevelopmentStatus.NOT_STARTED,
        isDraft: true,
        draftSavedAt: new Date(),
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
      },
    });

    await this.createActivityLog(issue.id, userId, 'DRAFT_CREATED', 'Issue', issue.id, null, issue);

    return issue;
  }

  async updateDraft(id: string, updateIssueDto: UpdateIssueDto, userId: string) {
    const issue = await this.findOne(id);
    
    if (!issue.isDraft) {
      throw new ForbiddenException('Only draft issues can be updated as drafts');
    }

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: {
        ...updateIssueDto,
        draftSavedAt: new Date(),
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
      },
    });

    await this.createActivityLog(id, userId, 'DRAFT_UPDATED', 'Issue', id, issue, updatedIssue);

    return updatedIssue;
  }

  async submitDraft(id: string, userId: string) {
    const issue = await this.findOne(id);
    
    if (!issue.isDraft) {
      throw new ForbiddenException('Issue is not a draft');
    }

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: {
        status: IssueStatus.SUBMITTED,
        isDraft: false,
        draftSavedAt: null,
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
      },
    });

    await this.createStatusHistory(id, IssueStatus.DRAFT, IssueStatus.SUBMITTED, userId, 'Draft submitted');
    await this.createActivityLog(id, userId, 'DRAFT_SUBMITTED', 'Issue', id, issue, updatedIssue);

    return updatedIssue;
  }

  async findAll(query: IssueQueryDto, userId?: string, userRole?: string) {
    const where: any = {};

    if (query.status) where.status = query.status;
    if (query.developmentStatus) where.developmentStatus = query.developmentStatus;
    if (query.priority) where.priority = query.priority;
    if (query.institutionId) where.institutionId = query.institutionId;
    if (query.moduleId) where.moduleId = query.moduleId;
    if (query.issueTypeId) where.issueTypeId = query.issueTypeId;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.submittedById) where.submittedById = query.submittedById;
    if (query.assignedToId) where.assignedToId = query.assignedToId;
    if (query.reviewedById) where.reviewedById = query.reviewedById;
    if (query.approvedById) where.approvedById = query.approvedById;
    if (query.isOverdue !== undefined) where.isOverdue = query.isOverdue;
    if (query.isReopened !== undefined) where.isReopened = query.isReopened;
    if (query.isDraft !== undefined) where.isDraft = query.isDraft;

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { trackingNumber: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    if (userRole === 'INSTITUTION_USER' && userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user?.institutionId) {
        where.institutionId = user.institutionId;
      }
    }

    if (userRole === 'DEVELOPER_TEAM' && userId) {
      where.assignedToId = userId;
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const [issues, total] = await Promise.all([
      this.prisma.issue.findMany({
        where,
        include: {
          institution: true,
          department: true,
          module: true,
          issueType: true,
          category: true,
          submittedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewedBy: { select: { id: true, firstName: true, lastName: true } },
          approvedBy: { select: { id: true, firstName: true, lastName: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { attachments: true, comments: true, progress: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.issue.count({ where }),
    ]);

    return {
      data: issues,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, userId?: string, userRole?: string) {
    const issue = await this.prisma.issue.findUnique({
      where: { id },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        projectManager: { select: { id: true, firstName: true, lastName: true, email: true } },
        reviewedBy: { select: { id: true, firstName: true, lastName: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        attachments: true,
        approvals: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
        progress: { include: { user: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } },
        comments: { include: { user: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } },
        verifications: { include: { verifiedBy: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } },
        statusHistory: { include: { changedBy: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } },
        duplicateOf: { select: { id: true, trackingNumber: true, title: true } },
        duplicates: { select: { id: true, trackingNumber: true, title: true } },
        assignments: { include: { assignedTo: { select: { id: true, firstName: true, lastName: true } }, assignedBy: { select: { id: true, firstName: true, lastName: true } } } },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${id} not found`);
    }

    if (userRole === 'INSTITUTION_USER' && userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user?.institutionId && issue.institutionId !== user.institutionId) {
        throw new ForbiddenException('Access denied');
      }
    }

    if (userRole === 'DEVELOPER_TEAM' && userId && issue.assignedToId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return issue;
  }

  async update(id: string, updateIssueDto: UpdateIssueDto, userId: string) {
    const issue = await this.findOne(id);

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: updateIssueDto,
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
      },
    });

    await this.createActivityLog(id, userId, 'ISSUE_UPDATED', 'Issue', id, issue, updatedIssue);

    return updatedIssue;
  }

  async remove(id: string, userId: string) {
    const issue = await this.findOne(id);
    await this.createActivityLog(id, userId, 'ISSUE_DELETED', 'Issue', id, issue, null);
    return this.prisma.issue.delete({ where: { id } });
  }

  async findByInstitution(institutionId: string, userId?: string, userRole?: string) {
    return this.findAll({ institutionId } as IssueQueryDto, userId, userRole);
  }

  async findByStatus(status: IssueStatus, userId?: string, userRole?: string) {
    return this.findAll({ status } as IssueQueryDto, userId, userRole);
  }

  async findOverdue(userId?: string, userRole?: string) {
    return this.findAll({ isOverdue: true } as IssueQueryDto, userId, userRole);
  }

  async getDashboardStats(userId: string, userRole: string) {
    const where: any = {};

    if (userRole === 'INSTITUTION_USER') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user?.institutionId) {
        where.institutionId = user.institutionId;
      }
    } else if (userRole === 'DEVELOPER_TEAM') {
      where.assignedToId = userId;
    }

    const [
      total,
      draft,
      submitted,
      underReview,
      approved,
      rejected,
      assigned,
      underImplementation,
      underVerification,
      verified,
      closed,
      overdue,
    ] = await Promise.all([
      this.prisma.issue.count({ where }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.DRAFT } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.SUBMITTED } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.UNDER_REVIEW } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.APPROVED } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.REJECTED } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.ASSIGNED } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.UNDER_IMPLEMENTATION } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.UNDER_VERIFICATION } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.VERIFIED } }),
      this.prisma.issue.count({ where: { ...where, status: IssueStatus.CLOSED } }),
      this.prisma.issue.count({ where: { ...where, isOverdue: true } }),
    ]);

    return {
      totalIssues: total,
      pendingIssues: assigned + underImplementation + underVerification,
      completedIssues: verified + closed,
      overdueIssues: overdue,
      total,
      draft,
      submitted,
      underReview,
      approved,
      rejected,
      assigned,
      underImplementation,
      underVerification,
      verified,
      closed,
      overdue,
    };
  }

  async getCommissionerDashboard() {
    const [
      totalIssues,
      solvedIssues,
      unsolvedIssues,
      inProgressIssues,
      pendingApproval,
      rejectedIssues,
      overdueIssues,
      byInstitution,
      byModule,
      byPriority,
      byDevelopmentStatus,
    ] = await Promise.all([
      this.prisma.issue.count(),
      this.prisma.issue.count({ where: { status: { in: [IssueStatus.VERIFIED, IssueStatus.CLOSED] } } }),
      this.prisma.issue.count({ where: { status: { notIn: [IssueStatus.VERIFIED, IssueStatus.CLOSED, IssueStatus.REJECTED] } } }),
      this.prisma.issue.count({ where: { status: { in: [IssueStatus.UNDER_IMPLEMENTATION, IssueStatus.UNDER_VERIFICATION] } } }),
      this.prisma.issue.count({ where: { status: { in: [IssueStatus.SUBMITTED, IssueStatus.UNDER_REVIEW] } } }),
      this.prisma.issue.count({ where: { status: IssueStatus.REJECTED } }),
      this.prisma.issue.count({ where: { isOverdue: true } }),
      this.prisma.issue.groupBy({
        by: ['institutionId'],
        _count: { id: true },
      }),
      this.prisma.issue.groupBy({
        by: ['moduleId'],
        _count: { id: true },
      }),
      this.prisma.issue.groupBy({
        by: ['priority'],
        _count: { id: true },
      }),
      this.prisma.issue.groupBy({
        by: ['developmentStatus'],
        _count: { id: true },
      }),
    ]);

    return {
      totalIssues,
      solvedIssues,
      unsolvedIssues,
      inProgressIssues,
      pendingApproval,
      rejectedIssues,
      overdueIssues,
      byInstitution,
      byModule,
      byPriority,
      byDevelopmentStatus,
    };
  }

  async sendToDeveloperTeam(id: string, userId: string, additionalInfo?: string) {
    const issue = await this.findOne(id);
    
    if (issue.status !== IssueStatus.ASSIGNED && issue.status !== IssueStatus.UNDER_REVIEW) {
      throw new ForbiddenException('Issue must be assigned or under review to send to developer team');
    }

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: {
        status: IssueStatus.UNDER_IMPLEMENTATION,
        developmentStatus: DevelopmentStatus.IN_PROGRESS,
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
        assignedTo: true,
      },
    });

    // Create comment with additional information
    if (additionalInfo) {
      await this.prisma.issueComment.create({
        data: {
          issueId: id,
          userId,
          content: `Sent to Developer Team. Additional Information: ${additionalInfo}`,
        },
      });
    }

    await this.createStatusHistory(id, issue.status, IssueStatus.UNDER_IMPLEMENTATION, userId, 'Sent to developer team');
    await this.createActivityLog(id, userId, 'SENT_TO_DEVELOPER', 'Issue', id, issue, updatedIssue);

    // Create notification for developer team
    if (issue.assignedToId) {
      await this.prisma.notification.create({
        data: {
          userId: issue.assignedToId,
          title: 'Issue Sent to Developer Team',
          message: `Issue ${issue.trackingNumber} has been sent to developer team for implementation`,
          type: 'STATUS_CHANGE',
          issueId: id,
          isRead: false,
        },
      });
    }

    return updatedIssue;
  }

  async startTask(id: string, userId: string, taskDetails?: string) {
    const issue = await this.findOne(id);
    
    if (issue.status !== IssueStatus.ASSIGNED) {
      throw new ForbiddenException('Issue must be assigned to start task');
    }

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: {
        status: IssueStatus.UNDER_IMPLEMENTATION,
        developmentStatus: DevelopmentStatus.IN_PROGRESS,
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
        assignedTo: true,
      },
    });

    // Create comment with task details
    if (taskDetails) {
      await this.prisma.issueComment.create({
        data: {
          issueId: id,
          userId,
          content: `Task started. Details: ${taskDetails}`,
        },
      });
    }

    await this.createStatusHistory(id, issue.status, IssueStatus.UNDER_IMPLEMENTATION, userId, 'Task started');
    await this.createActivityLog(id, userId, 'TASK_STARTED', 'Issue', id, issue, updatedIssue);

    return updatedIssue;
  }

  async finishTask(id: string, userId: string, completionNotes?: string, actualHours?: number) {
    const issue = await this.findOne(id);
    
    if (issue.status !== IssueStatus.UNDER_IMPLEMENTATION) {
      throw new ForbiddenException('Issue must be under implementation to finish task');
    }

    const now = new Date();
    const slaDeadline = issue.slaDeadline ? new Date(issue.slaDeadline) : null;
    const isOverdue = slaDeadline ? now > slaDeadline : false;

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: {
        status: IssueStatus.UNDER_VERIFICATION,
        developmentStatus: DevelopmentStatus.COMPLETED,
        actualCompletionDate: now,
        isOverdue,
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
        assignedTo: true,
        projectManager: true,
      },
    });

    // Create comment with completion notes
    if (completionNotes) {
      await this.prisma.issueComment.create({
        data: {
          issueId: id,
          userId,
          content: `Task completed. Notes: ${completionNotes}${actualHours ? ` | Actual Hours: ${actualHours}` : ''}`,
        },
      });
    }

    await this.createStatusHistory(id, issue.status, IssueStatus.UNDER_VERIFICATION, userId, 'Task finished');
    await this.createActivityLog(id, userId, 'TASK_FINISHED', 'Issue', id, issue, updatedIssue);

    // Create notification for project manager
    if (issue.projectManagerId) {
      await this.prisma.notification.create({
        data: {
          userId: issue.projectManagerId,
          title: 'Task Completed - Ready for Verification',
          message: `Issue ${issue.trackingNumber} has been completed and is ready for verification${isOverdue ? ' (OVERDUE)' : ''}. Completion Notes: ${completionNotes || 'N/A'}${actualHours ? ` | Hours: ${actualHours}` : ''}`,
          type: 'STATUS_CHANGE',
          issueId: id,
          isRead: false,
        },
      });
    }

    // Create notification for issue creator
    if (issue.submittedById) {
      await this.prisma.notification.create({
        data: {
          userId: issue.submittedById,
          title: 'Issue Resolution Ready for Review',
          message: `Your issue ${issue.trackingNumber} has been resolved and is ready for your review. Please verify if the solution meets your requirements.${isOverdue ? ' (Note: This was completed after SLA deadline)' : ''}`,
          type: 'STATUS_CHANGE',
          issueId: id,
          isRead: false,
        },
      });
    }

    // Create notification for tracking officer if different from project manager
    if (issue.assignedToId && issue.assignedToId !== issue.projectManagerId) {
      await this.prisma.notification.create({
        data: {
          userId: issue.assignedToId,
          title: 'Task Completed',
          message: `Issue ${issue.trackingNumber} has been completed and sent for verification`,
          type: 'STATUS_CHANGE',
          issueId: id,
          isRead: false,
        },
      });
    }

    return updatedIssue;
  }

  async verifyIssue(id: string, userId: string, userRole: string, verificationNotes?: string, isAccepted?: boolean) {
    const issue = await this.findOne(id);
    
    if (issue.status !== IssueStatus.UNDER_VERIFICATION) {
      throw new ForbiddenException('Issue must be under verification to verify');
    }

    const isProjectManager = userRole === 'PROJECT_MANAGER' || userRole === 'SYSTEM_ADMIN';
    const isIssueCreator = issue.submittedById === userId;

    if (!isProjectManager && !isIssueCreator) {
      throw new ForbiddenException('Only project manager or issue creator can verify');
    }

    const newStatus = isAccepted ? IssueStatus.VERIFIED : IssueStatus.UNDER_IMPLEMENTATION;
    const newDevStatus = isAccepted ? DevelopmentStatus.COMPLETED : DevelopmentStatus.IN_PROGRESS;

    const updatedIssue = await this.prisma.issue.update({
      where: { id },
      data: {
        status: newStatus,
        developmentStatus: newDevStatus,
      },
      include: {
        institution: true,
        department: true,
        module: true,
        issueType: true,
        category: true,
        submittedBy: true,
        assignedTo: true,
        projectManager: true,
      },
    });

    // Create verification record
    await this.prisma.issueVerification.create({
      data: {
        issueId: id,
        verifiedById: userId,
        result: isAccepted ? 'PASSED' : 'FAILED',
        comments: verificationNotes,
      },
    });

    // Create comment
    await this.prisma.issueComment.create({
      data: {
        issueId: id,
        userId,
        content: `Issue ${isAccepted ? 'ACCEPTED' : 'REJECTED'} for verification. Notes: ${verificationNotes || 'N/A'}`,
      },
    });

    await this.createStatusHistory(id, issue.status, newStatus, userId, `Verification ${isAccepted ? 'accepted' : 'rejected'}`);
    await this.createActivityLog(id, userId, 'ISSUE_VERIFIED', 'Issue', id, issue, updatedIssue);

    // Create notifications
    const notificationUsers = [issue.projectManagerId, issue.submittedById, issue.assignedToId].filter(Boolean);
    const uniqueUsers = [...new Set(notificationUsers)];

    for (const notifyUserId of uniqueUsers) {
      if (notifyUserId !== userId) {
        await this.prisma.notification.create({
          data: {
            userId: notifyUserId,
            title: `Issue ${isAccepted ? 'Verified' : 'Verification Rejected'}`,
            message: `Issue ${issue.trackingNumber} has been ${isAccepted ? 'verified and accepted' : 'rejected during verification'}. Notes: ${verificationNotes || 'N/A'}`,
            type: 'STATUS_CHANGE',
            issueId: id,
            isRead: false,
          },
        });
      }
    }

    return updatedIssue;
  }

  async getPerformanceDashboard(userId: string, userRole: string) {
    const where: any = {};

    if (userRole === 'TRACKING_OFFICER') {
      where.assignedToId = userId;
    } else if (userRole === 'PROJECT_MANAGER') {
      where.projectManagerId = userId;
    } else if (userRole === 'INSTITUTION_USER') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (user?.institutionId) {
        where.institutionId = user.institutionId;
      }
    }

    const [
      totalAssigned,
      completedIssues,
      overdueIssues,
      avgCompletionTime,
      issuesByStatus,
      issuesByPriority,
      recentActivity,
    ] = await Promise.all([
      this.prisma.issue.count({ where }),
      this.prisma.issue.count({ where: { ...where, status: { in: [IssueStatus.VERIFIED, IssueStatus.CLOSED] } } }),
      this.prisma.issue.count({ where: { ...where, isOverdue: true } }),
      this.prisma.issue.aggregate({
        where: { ...where, actualCompletionDate: { not: null } },
        _avg: {
          // Calculate average time between createdAt and actualCompletionDate
        },
      }),
      this.prisma.issue.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      this.prisma.issue.groupBy({
        by: ['priority'],
        where,
        _count: { id: true },
      }),
      this.prisma.issue.findMany({
        where,
        include: {
          submittedBy: { select: { id: true, firstName: true, lastName: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
          projectManager: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 10,
      }),
    ]);

    // Calculate completion rate
    const completionRate = totalAssigned > 0 ? (completedIssues / totalAssigned) * 100 : 0;

    // Calculate average completion time in hours
    const issuesWithCompletionTime = await this.prisma.issue.findMany({
      where: { ...where, actualCompletionDate: { not: null } },
      select: {
        createdAt: true,
        actualCompletionDate: true,
      },
    });

    let avgHours = 0;
    if (issuesWithCompletionTime.length > 0) {
      const totalHours = issuesWithCompletionTime.reduce((sum, issue) => {
        const diff = new Date(issue.actualCompletionDate!).getTime() - new Date(issue.createdAt).getTime();
        return sum + (diff / (1000 * 60 * 60));
      }, 0);
      avgHours = totalHours / issuesWithCompletionTime.length;
    }

    return {
      totalAssigned,
      completedIssues,
      overdueIssues,
      completionRate: Math.round(completionRate * 100) / 100,
      avgCompletionTimeHours: Math.round(avgHours * 100) / 100,
      issuesByStatus: issuesByStatus.map(item => ({
        status: item.status,
        count: item._count.id,
      })),
      issuesByPriority: issuesByPriority.map(item => ({
        priority: item.priority,
        count: item._count.id,
      })),
      recentActivity,
    };
  }

  private async generateTrackingNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.issue.count({
      where: {
        createdAt: {
          gte: new Date(`${year}-01-01`),
          lt: new Date(`${year + 1}-01-01`),
        },
      },
    });
    return `ICS-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  private async createStatusHistory(
    issueId: string,
    fromStatus: IssueStatus | null,
    toStatus: IssueStatus,
    changedById: string,
    reason?: string,
  ) {
    return this.prisma.issueStatusHistory.create({
      data: {
        issueId,
        fromStatus,
        toStatus,
        changedById,
        reason,
      },
    });
  }

  private async createActivityLog(
    issueId: string,
    userId: string,
    action: string,
    entityType: string,
    entityId: string,
    oldValues: any,
    newValues: any,
  ) {
    return this.prisma.issueActivityLog.create({
      data: {
        issueId,
        userId,
        action,
        entityType,
        entityId,
        oldValues,
        newValues,
      },
    });
  }
}
