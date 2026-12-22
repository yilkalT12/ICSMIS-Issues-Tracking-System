import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssignmentStatus } from '@prisma/client';

@Injectable()
export class AssignmentsService {
  constructor(private prisma: PrismaService) {}

  async createAssignment(issueId: string, assignedToId: string, assignedById: string, data: any) {
    const issue = await this.prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) throw new NotFoundException('Issue not found');

    if (issue.status !== 'APPROVED' && issue.status !== 'SUBMITTED' && issue.status !== 'UNDER_REVIEW') {
      throw new BadRequestException('Issue must be approved, submitted, or under review before assignment');
    }

    const assignment = await this.prisma.issueAssignment.create({
      data: {
        issueId,
        assignedToId,
        assignedById,
        teamName: data.teamName,
        deadline: data.deadline ? new Date(data.deadline) : null,
        expectedDeliverables: data.expectedDeliverables,
        status: AssignmentStatus.PENDING,
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: { select: { id: true, trackingNumber: true, title: true } },
      },
    });

    // Update issue status and assignedToId
    await this.prisma.issue.update({
      where: { id: issueId },
      data: {
        status: 'ASSIGNED',
        assignedToId,
      },
    });

    // Create notification for the assigned user
    await this.prisma.notification.create({
      data: {
        userId: assignedToId,
        title: 'New Issue Assignment',
        message: `You have been assigned to issue: ${issue.title} (${issue.trackingNumber})`,
        type: 'ASSIGNMENT',
        issueId,
        isRead: false,
      },
    });

    // Create notification for project manager about assignment
    if (issue.projectManagerId) {
      await this.prisma.notification.create({
        data: {
          userId: issue.projectManagerId,
          title: 'Issue Assigned',
          message: `Issue ${issue.trackingNumber} has been assigned to a tracking officer`,
          type: 'ASSIGNMENT',
          issueId,
          isRead: false,
        },
      });
    }

    return assignment;
  }

  async getAssignmentById(id: string) {
    const assignment = await this.prisma.issueAssignment.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: {
          select: {
            id: true,
            trackingNumber: true,
            title: true,
            status: true,
            priority: true,
            institution: { select: { name: true } },
            module: { select: { name: true } },
          },
        },
      },
    });

    if (!assignment) throw new NotFoundException('Assignment not found');
    return assignment;
  }

  async getAssignmentsByIssue(issueId: string) {
    return this.prisma.issueAssignment.findMany({
      where: { issueId },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAssignmentsByUser(userId: string, status?: AssignmentStatus) {
    const where: any = { assignedToId: userId };
    if (status) where.status = status;

    return this.prisma.issueAssignment.findMany({
      where,
      include: {
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: {
          select: {
            id: true,
            trackingNumber: true,
            title: true,
            status: true,
            priority: true,
            institution: { select: { name: true } },
            module: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async acceptAssignment(id: string, userId: string, notes?: string) {
    const assignment = await this.prisma.issueAssignment.findUnique({ where: { id } });
    if (!assignment) throw new NotFoundException('Assignment not found');

    if (assignment.assignedToId !== userId) {
      throw new BadRequestException('You are not assigned to this task');
    }

    if (assignment.status !== AssignmentStatus.PENDING) {
      throw new BadRequestException('Assignment is not pending');
    }

    const updatedAssignment = await this.prisma.issueAssignment.update({
      where: { id },
      data: {
        status: AssignmentStatus.ACCEPTED,
        acceptedAt: new Date(),
        acceptanceNotes: notes,
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: { select: { id: true, trackingNumber: true, title: true } },
      },
    });

    return updatedAssignment;
  }

  async declineAssignment(id: string, userId: string, reason: string) {
    const assignment = await this.prisma.issueAssignment.findUnique({ where: { id } });
    if (!assignment) throw new NotFoundException('Assignment not found');

    if (assignment.assignedToId !== userId) {
      throw new BadRequestException('You are not assigned to this task');
    }

    if (assignment.status !== AssignmentStatus.PENDING) {
      throw new BadRequestException('Assignment is not pending');
    }

    const updatedAssignment = await this.prisma.issueAssignment.update({
      where: { id },
      data: {
        status: AssignmentStatus.DECLINED,
        rejectionReason: reason,
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: { select: { id: true, trackingNumber: true, title: true } },
      },
    });

    return updatedAssignment;
  }

  async updateAssignmentStatus(id: string, status: AssignmentStatus, userId: string) {
    const assignment = await this.prisma.issueAssignment.findUnique({ where: { id } });
    if (!assignment) throw new NotFoundException('Assignment not found');

    const updatedAssignment = await this.prisma.issueAssignment.update({
      where: { id },
      data: {
        status,
        ...(status === AssignmentStatus.COMPLETED && { completedAt: new Date() }),
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: { select: { id: true, trackingNumber: true, title: true } },
      },
    });

    return updatedAssignment;
  }

  async reassignIssue(issueId: string, newAssignedToId: string, assignedById: string, reason?: string) {
    const issue = await this.prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) throw new NotFoundException('Issue not found');

    // Mark current assignments as reassigned
    await this.prisma.issueAssignment.updateMany({
      where: { issueId, status: { in: [AssignmentStatus.PENDING, AssignmentStatus.ACCEPTED, AssignmentStatus.IN_PROGRESS] } },
      data: { status: AssignmentStatus.REASSIGNED },
    });

    // Create new assignment
    const assignment = await this.prisma.issueAssignment.create({
      data: {
        issueId,
        assignedToId: newAssignedToId,
        assignedById,
        status: AssignmentStatus.PENDING,
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        issue: { select: { id: true, trackingNumber: true, title: true } },
      },
    });

    // Update issue assignedToId
    await this.prisma.issue.update({
      where: { id: issueId },
      data: { assignedToId: newAssignedToId },
    });

    return assignment;
  }

  async getWorkloadByUser(userId: string) {
    const assignments = await this.prisma.issueAssignment.findMany({
      where: {
        assignedToId: userId,
        status: { in: [AssignmentStatus.PENDING, AssignmentStatus.ACCEPTED, AssignmentStatus.IN_PROGRESS] },
      },
      include: {
        issue: {
          select: {
            id: true,
            trackingNumber: true,
            title: true,
            status: true,
            priority: true,
          },
        },
      },
    });

    return {
      total: assignments.length,
      pending: assignments.filter(a => a.status === AssignmentStatus.PENDING).length,
      accepted: assignments.filter(a => a.status === AssignmentStatus.ACCEPTED).length,
      inProgress: assignments.filter(a => a.status === AssignmentStatus.IN_PROGRESS).length,
      assignments,
    };
  }
}
