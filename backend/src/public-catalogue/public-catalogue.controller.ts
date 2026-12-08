import { Body, Controller, Get, HttpCode, HttpStatus, Injectable, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PrescriptionTextDto } from './prescription-text.dto.js';
import { ThrottlerGuard } from '@nestjs/throttler';
import { MarketplaceService } from '../marketplace/marketplace.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';

/**
 * Limits each visitor by their IP address. Behind Render's proxy the visitor's address is in
 * X-Forwarded-For; the last entry is the one Render's proxy added (earlier ones can be faked).
 */
@Injectable()
export class GuestThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const forwarded = String(req.headers?.['x-forwarded-for'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return forwarded.length ? forwarded[forwarded.length - 1] : String(req.ip);
  }
}

/**
 * Where a medicine can be found, for guests: how many pharmacies have it and the price range.
 * Which pharmacies, their addresses, phones and locations need an account.
 */
export const availabilitySummary = (
  pharmacies: Array<{ lowest_price?: unknown; highest_price?: unknown }>,
) => {
  const prices = pharmacies
    .flatMap((p) => [Number(p.lowest_price), Number(p.highest_price)])
    .filter((n) => Number.isFinite(n) && n > 0);
  return {
    in_stock: pharmacies.length > 0,
    pharmacy_count: pharmacies.length,
    lowest_price: prices.length ? Math.min(...prices) : null,
    highest_price: prices.length ? Math.max(...prices) : null,
  };
};

/** Browsing for visitors without an account (website and mobile app). */
@ApiTags('Public (guests)')
@Controller('api/public')
@UseGuards(GuestThrottlerGuard)
export class PublicCatalogueController {
  constructor(private readonly marketplace: MarketplaceService) {}

  @Get('medicines')
  @ApiOperation({ summary: 'Search medicines that pharmacies have in stock (no account needed)' })
  @ApiQuery({ name: 'q', required: false, description: 'Name, brand, or what it treats; typos are fine' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  searchMedicines(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<unknown> {
    // Same cached results patients get: medicines, prices from, and how many pharmacies.
    return this.marketplace.getMedicines(q, limit ?? '24', offset);
  }

  @Post('prescription-text')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Find catalogue medicines in text read from a prescription photo (no account needed)',
    description: 'The photo is read on the device (OCR); only the text is sent. Returns the names to search for, in prescription order.',
  })
  matchPrescription(@Body() dto: PrescriptionTextDto): Promise<unknown> {
    return this.marketplace.matchPrescriptionText(dto.text);
  }

  @Get('medicines/:medicineId')
  @ApiOperation({ summary: 'A medicine and a summary of where it is available (no account needed)' })
  async getMedicine(@Param('medicineId', ParseIntPipe) medicineId: number): Promise<ApiResponse> {
    const res: any = await this.marketplace.getMedicinePharmacies(medicineId);
    return {
      success: true,
      message: 'Medicine retrieved successfully.',
      data: {
        medicine: res.data.medicine,
        availability: availabilitySummary(res.data.pharmacies || []),
      },
    };
  }
}
