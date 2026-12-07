import { PickType } from '@nestjs/swagger';
import { RegisterPatientDto } from './register-patient.dto.js';

/** The details an account created with Google still needs (same rules as signing up). */
export class CompletePatientProfileDto extends PickType(RegisterPatientDto, [
  'dateOfBirth',
  'phoneNumber',
  'gender',
  'householdRole',
  'nationalId',
] as const) {}
