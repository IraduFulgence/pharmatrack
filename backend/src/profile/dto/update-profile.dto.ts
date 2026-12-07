import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName?: string;

  /** Send an empty string to remove your email (patients only need a phone number). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.email !== '')
  @IsEmail({}, { message: 'Email must be a valid email address.' })
  email?: string;

  @ApiPropertyOptional({ example: '+250788123456' })
  @IsOptional()
  @Matches(/^\+[1-9]\d{6,14}$/, {
    message: 'Phone number must follow international format (e.g., +250788123456).',
  })
  phoneNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'The new password must be at least 8 characters.' })
  @MaxLength(128)
  password?: string;

  /** Required when changing the password. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  currentPassword?: string;
}
