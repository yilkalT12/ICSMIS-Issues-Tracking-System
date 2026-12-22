import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateIssueTypeDto {
  @ApiProperty({ example: 'Bug' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Software defect or error', required: false })
  @IsOptional()
  @IsString()
  description?: string;
}
