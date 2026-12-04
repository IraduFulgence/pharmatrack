import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsLatitude, IsLongitude, IsOptional } from 'class-validator';
import type { TravelMode } from '../directions.service.js';

export class RouteQueryDto {
  @ApiProperty({ example: -1.9441 })
  @Type(() => Number)
  @IsLatitude({ message: 'fromLat must be a valid latitude.' })
  fromLat!: number;

  @ApiProperty({ example: 30.0619 })
  @Type(() => Number)
  @IsLongitude({ message: 'fromLng must be a valid longitude.' })
  fromLng!: number;

  @ApiProperty({ example: -1.9536 })
  @Type(() => Number)
  @IsLatitude({ message: 'toLat must be a valid latitude.' })
  toLat!: number;

  @ApiProperty({ example: 30.0605 })
  @Type(() => Number)
  @IsLongitude({ message: 'toLng must be a valid longitude.' })
  toLng!: number;

  @ApiPropertyOptional({ enum: ['driving', 'walking'], default: 'driving' })
  @IsOptional()
  @IsIn(['driving', 'walking'], { message: 'mode must be driving or walking.' })
  mode?: TravelMode;
}
