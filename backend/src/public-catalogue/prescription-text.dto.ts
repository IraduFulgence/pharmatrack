import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class PrescriptionTextDto {
  @ApiProperty({ description: 'Text read from a prescription photo (OCR), up to 5000 characters.' })
  @IsString()
  @MaxLength(5000, { message: 'The prescription text is too long.' })
  text: string;
}
