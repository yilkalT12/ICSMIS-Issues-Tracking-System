import { IsString, IsOptional, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'CUSTOM_ROLE' })
  @IsString()
  @MinLength(3)
  name: string;

  @ApiProperty({ example: 'Custom role description', required: false })
  @IsOptional()
  @IsString()
  description?: string;
}
