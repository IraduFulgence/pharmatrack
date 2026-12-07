import { Controller, Get, Injectable, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { DirectionsService } from './directions.service.js';
import { RouteQueryDto } from './dto/route-query.dto.js';

/**
 * Limits each signed-in user, not each IP address: behind Render's proxy many users can
 * share one IP, so an IP limit would let one busy phone block everyone else.
 */
@Injectable()
class PerUserThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return req.user?.sub ? `user:${req.user.sub}` : String(req.ip);
  }
}

@ApiTags('Directions')
@ApiBearerAuth()
@Controller('api/directions')
// JwtAuthGuard first, so the throttler knows who the user is.
@UseGuards(JwtAuthGuard, PerUserThrottlerGuard)
export class DirectionsController {
  constructor(private readonly directions: DirectionsService) {}

  @Get()
  @ApiOperation({ summary: 'Road route between two points (OpenStreetMap data via OpenRouteService)' })
  getRoute(@Query() q: RouteQueryDto) {
    return this.directions.getRoute(
      { latitude: q.fromLat, longitude: q.fromLng },
      { latitude: q.toLat, longitude: q.toLng },
      q.mode ?? 'driving',
    );
  }
}
