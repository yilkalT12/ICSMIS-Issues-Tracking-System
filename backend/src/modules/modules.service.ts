import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateModuleDto } from './dto/create-module.dto';
import { UpdateModuleDto } from './dto/update-module.dto';

@Injectable()
export class ModulesService {
  constructor(private prisma: PrismaService) {}

  async create(createModuleDto: CreateModuleDto) {
    if (createModuleDto.code) {
      const existing = await this.prisma.icsMisModule.findUnique({
        where: { code: createModuleDto.code },
      });

      if (existing) {
        throw new ConflictException('Module with this code already exists');
      }
    }

    const code = createModuleDto.code || createModuleDto.name.toUpperCase().replace(/\s+/g, '_');

    return this.prisma.icsMisModule.create({
      data: {
        ...createModuleDto,
        code,
      },
      include: {
        _count: { select: { issues: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.icsMisModule.findMany({
      include: {
        projectManager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: { select: { issues: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const module = await this.prisma.icsMisModule.findUnique({
      where: { id },
      include: {
        projectManager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: { select: { issues: true } },
      },
    });

    if (!module) {
      throw new NotFoundException(`Module with ID ${id} not found`);
    }

    return module;
  }

  async update(id: string, updateModuleDto: UpdateModuleDto) {
    await this.findOne(id);
    return this.prisma.icsMisModule.update({
      where: { id },
      data: updateModuleDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.icsMisModule.delete({ where: { id } });
  }

  async findActive() {
    return this.prisma.icsMisModule.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }
}
