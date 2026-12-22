import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInstitutionDto } from './dto/create-institution.dto';
import { UpdateInstitutionDto } from './dto/update-institution.dto';

@Injectable()
export class InstitutionsService {
  constructor(private prisma: PrismaService) {}

  async create(createInstitutionDto: CreateInstitutionDto) {
    // Generate code from name if not provided
    const code = createInstitutionDto.code || createInstitutionDto.name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');

    const existing = await this.prisma.institution.findUnique({
      where: { code },
    });

    if (existing) {
      throw new ConflictException('Institution with this code already exists');
    }

    return this.prisma.institution.create({
      data: {
        ...createInstitutionDto,
        code,
      },
      include: {
        departments: true,
        _count: { select: { users: true, issues: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.institution.findMany({
      include: {
        departments: true,
        _count: { select: { users: true, issues: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
      include: {
        departments: true,
        users: {
          include: { role: true, department: true },
        },
        _count: { select: { issues: true } },
      },
    });

    if (!institution) {
      throw new NotFoundException(`Institution with ID ${id} not found`);
    }

    return institution;
  }

  async update(id: string, updateInstitutionDto: UpdateInstitutionDto) {
    await this.findOne(id);
    return this.prisma.institution.update({
      where: { id },
      data: updateInstitutionDto,
      include: {
        departments: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.institution.delete({ where: { id } });
  }

  async findActive() {
    return this.prisma.institution.findMany({
      where: { isActive: true },
      include: {
        departments: true,
      },
      orderBy: { name: 'asc' },
    });
  }
}
