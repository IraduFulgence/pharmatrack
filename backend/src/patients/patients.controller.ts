
import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse as SwaggerResponse,
  ApiQuery,
} from '@nestjs/swagger';

import { PatientsService } from './patients.service.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';

import { NearbyPharmaciesDto } from './dto/nearby-pharmacies.dto.js';
import { SearchMedicineDto } from './dto/search-medicine.dto.js';

@ApiTags('Patients')
@ApiBearerAuth()
@Controller('api/patients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PATIENT')
export class PatientsController {
  constructor(
    private readonly patientsService: PatientsService,
  ) {}

  // ─────────────────────────────────────────
  // MEDICINE ENDPOINTS
  // ─────────────────────────────────────────

  @Get('medicines/search')
  @ApiOperation({
    summary: 'Search medicines and find nearby pharmacies with available stock',
  })
  @ApiQuery({
    name: 'name',
    required: true,
    description: 'Medicine name to search for',
  })
  @ApiQuery({
    name: 'latitude',
    required: false,
    description: 'Patient latitude',
  })
  @ApiQuery({
    name: 'longitude',
    required: false,
    description: 'Patient longitude',
  })
  @ApiQuery({
    name: 'radius',
    required: false,
    description: 'Search radius in kilometres. Defaults to 5 km.',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Medicines and pharmacy availability retrieved successfully',
  })
  async searchMedicines(
    @Query() dto: SearchMedicineDto,
    @Query('latitude') latitude?: string,
    @Query('longitude') longitude?: string,
    @Query('radius') radius?: string,
  ) {
    return this.patientsService.searchMedicines(
      dto.name,
      latitude,
      longitude,
      radius,
    );
  }

  @Get('pharmacies/nearby')
  @ApiOperation({
    summary: 'Find nearby approved pharmacies',
  })
  @ApiQuery({
    name: 'latitude',
    required: true,
    description: 'Patient latitude',
  })
  @ApiQuery({
    name: 'longitude',
    required: true,
    description: 'Patient longitude',
  })
  @ApiQuery({
    name: 'medicineId',
    required: false,
    description: 'Filter pharmacies by medicine availability',
  })
  @ApiQuery({
    name: 'radius',
    required: false,
    description: 'Search radius in kilometres. Defaults to 5 km.',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Nearby pharmacies retrieved successfully',
  })
  async getNearbyPharmacies(
    @Query() dto: NearbyPharmaciesDto,
    @Query('radius') radius?: string,
  ) {
    return this.patientsService.getNearbyPharmacies(
      String(dto.latitude),
      String(dto.longitude),
      dto.medicineId,
      radius,
    );
  }

  // ─────────────────────────────────────────
  // PATIENT CHAT ENDPOINTS
  // ─────────────────────────────────────────

  @Post('chats')
  @ApiOperation({
    summary: 'Start a conversation with a pharmacy',
  })
  @SwaggerResponse({
    status: 201,
    description: 'Chat conversation opened successfully',
  })
  async startChat(
    @CurrentUser() user: JwtPayload,
    @Body('pharmacyId', ParseIntPipe) pharmacyId: number,
  ) {
    return this.patientsService.startChat(
      user.sub,
      pharmacyId,
    );
  }

  @Get('chats')
  @ApiOperation({
    summary: 'Get all conversations belonging to the patient',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Patient conversations retrieved successfully',
  })
  async getPatientChats(
    @CurrentUser() user: JwtPayload,
  ) {
    return this.patientsService.getPatientChats(
      user.sub,
    );
  }

  @Get('chats/:chatId/messages')
  @ApiOperation({
    summary: 'Get messages in a conversation',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Chat messages retrieved successfully',
  })
  async getPatientChatMessages(
    @CurrentUser() user: JwtPayload,
    @Param('chatId', ParseIntPipe) chatId: number,
  ) {
    return this.patientsService.getPatientChatMessages(
      user.sub,
      chatId,
    );
  }

  @Post('chats/:chatId/messages')
  @ApiOperation({
    summary: 'Send a message to a pharmacy',
  })
  @SwaggerResponse({
    status: 201,
    description: 'Message sent successfully',
  })
  async sendPatientChatMessage(
    @CurrentUser() user: JwtPayload,
    @Param('chatId', ParseIntPipe) chatId: number,
    @Body('message') message: string,
  ) {
    return this.patientsService.sendPatientChatMessage(
      user.sub,
      user.email,
      chatId,
      message,
    );
  }

  @Patch('chats/:chatId/messages/:messageId')
  @ApiOperation({
    summary: 'Edit your message within 10 minutes of sending',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Message edited successfully',
  })
  async editPatientChatMessage(
    @CurrentUser() user: JwtPayload,
    @Param('chatId', ParseIntPipe) chatId: number,
    @Param('messageId', ParseIntPipe) messageId: number,
    @Body('message') message: string,
  ) {
    return this.patientsService.editPatientChatMessage(
      user.sub,
      chatId,
      messageId,
      message,
    );
  }
}
