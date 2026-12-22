import { IsString, IsEnum, IsUUID, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IssuePriority } from '@prisma/client';

export class CreateIssueDto {
  @ApiProperty({ example: 'System crashes when uploading large files' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Detailed description of the issue...' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'Expected behavior after fix' })
  @IsString()
  expectedResult: string;

  @ApiProperty({ example: 'Current behavior' })
  @IsString()
  actualResult: string;

  @ApiProperty({ enum: IssuePriority, example: IssuePriority.HIGH })
  @IsEnum(IssuePriority)
  priority: IssuePriority;

  @ApiProperty({ example: 'uuid' })
  @IsUUID()
  moduleId: string;

  @ApiProperty({ example: 'uuid' })
  @IsUUID()
  issueTypeId: string;

  @ApiProperty({ example: 'uuid', required: false })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ example: 'John Doe' })
  @IsString()
  contactName: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsString()
  contactEmail: string;

  @ApiProperty({ example: '+251911234567', required: false })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiProperty({ example: '2024-12-31', required: false })
  @IsOptional()
  @IsDateString()
  expectedCompletionDate?: string;

  @ApiProperty({ example: 'FCSC', required: false })
  @IsOptional()
  @IsString()
  organizationName?: string;

  @ApiProperty({ example: 'uuid', required: false })
  @IsOptional()
  @IsUUID()
  projectManagerId?: string;

  @ApiProperty({ example: 'uuid', required: false })
  @IsOptional()
  @IsUUID()
  systemId?: string;
}
