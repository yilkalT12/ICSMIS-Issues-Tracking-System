import { Module } from '@nestjs/common';
import { IssueTypesService } from './issue-types.service';
import { IssueTypesController } from './issue-types.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [IssueTypesController],
  providers: [IssueTypesService],
  exports: [IssueTypesService],
})
export class IssueTypesModule {}
