import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIssueTypeDto } from './dto/create-issue-type.dto';
import { UpdateIssueTypeDto } from './dto/update-issue-type.dto';

@Injectable()
export class IssueTypesService {
  constructor(private prisma: PrismaService) {}

  async create(createIssueTypeDto: CreateIssueTypeDto) {
    const existing = await this.prisma.issueType.findUnique({
      where: { name: createIssueTypeDto.name },
    });

    if (existing) {
      throw new ConflictException('Issue type with this name already exists');
    }

    return this.prisma.issueType.create({
      data: createIssueTypeDto,
      include: {
        _count: { select: { issues: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.issueType.findMany({
      include: {
        _count: { select: { issues: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const issueType = await this.prisma.issueType.findUnique({
      where: { id },
      include: {
        _count: { select: { issues: true } },
      },
    });

    if (!issueType) {
      throw new NotFoundException(`Issue type with ID ${id} not found`);
    }

    return issueType;
  }

  async update(id: string, updateIssueTypeDto: UpdateIssueTypeDto) {
    await this.findOne(id);
    return this.prisma.issueType.update({
      where: { id },
      data: updateIssueTypeDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.issueType.delete({ where: { id } });
  }
}
