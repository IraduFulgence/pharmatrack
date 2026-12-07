import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class GoogleSignInDto {
  @ApiProperty({ description: 'The ID token (credential) returned by Google sign-in.' })
  @IsString()
  @IsNotEmpty({ message: 'The Google credential is missing.' })
  @MaxLength(4096)
  idToken: string;
}

export class GoogleLinkDto {
  @ApiProperty({ description: 'The linkToken returned by POST /api/auth/google when linkRequired is true.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  linkToken: string;

  @ApiProperty({ description: 'The password of the existing PharmaTrack account.' })
  @IsString()
  @IsNotEmpty({ message: 'Enter your PharmaTrack password.' })
  @MaxLength(200)
  password: string;
}
