var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Get, Post, Patch, Query, Body, Param, ParseIntPipe, UseGuards, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse as SwaggerResponse, } from '@nestjs/swagger';
import { PatientsService } from './patients.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { NearbyPharmaciesDto } from './dto/nearby-pharmacies.dto.js';
import { SearchMedicineDto } from './dto/search-medicine.dto.js';
let PatientsController = class PatientsController {
    patientsService;
    constructor(patientsService) {
        this.patientsService = patientsService;
    }
    async searchMedicines(dto) {
        return this.patientsService.searchMedicines(dto.name);
    }
    async getNearbyPharmacies(dto) {
        return this.patientsService.getNearbyPharmacies(String(dto.latitude), String(dto.longitude), dto.medicineId);
    }
    async startChat(user, pharmacyId) {
        return this.patientsService.startChat(user.sub, pharmacyId);
    }
    async getPatientChats(user) {
        return this.patientsService.getPatientChats(user.sub);
    }
    async getPatientChatMessages(user, chatId) {
        return this.patientsService.getPatientChatMessages(user.sub, chatId);
    }
    async sendPatientChatMessage(user, chatId, message) {
        return this.patientsService.sendPatientChatMessage(user.sub, user.email, chatId, message);
    }
    async editPatientChatMessage(user, chatId, messageId, message) {
        return this.patientsService.editPatientChatMessage(user.sub, chatId, messageId, message);
    }
};
__decorate([
    Get('medicines/search'),
    ApiOperation({ summary: 'Search for medicines' }),
    SwaggerResponse({
        status: 200,
        description: 'Medicines retrieved successfully',
    }),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SearchMedicineDto]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "searchMedicines", null);
__decorate([
    Get('pharmacies/nearby'),
    ApiOperation({ summary: 'Find nearby pharmacies' }),
    SwaggerResponse({
        status: 200,
        description: 'Nearby pharmacies retrieved successfully',
    }),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [NearbyPharmaciesDto]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "getNearbyPharmacies", null);
__decorate([
    Post('chats'),
    ApiOperation({
        summary: 'Start a conversation with a pharmacy',
    }),
    SwaggerResponse({
        status: 201,
        description: 'Chat conversation opened successfully',
    }),
    __param(0, CurrentUser()),
    __param(1, Body('pharmacyId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "startChat", null);
__decorate([
    Get('chats'),
    ApiOperation({
        summary: 'Get all conversations belonging to the patient',
    }),
    SwaggerResponse({
        status: 200,
        description: 'Patient conversations retrieved successfully',
    }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "getPatientChats", null);
__decorate([
    Get('chats/:chatId/messages'),
    ApiOperation({
        summary: 'Get messages in a conversation',
    }),
    SwaggerResponse({
        status: 200,
        description: 'Chat messages retrieved successfully',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('chatId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "getPatientChatMessages", null);
__decorate([
    Post('chats/:chatId/messages'),
    ApiOperation({
        summary: 'Send a message to a pharmacy',
    }),
    SwaggerResponse({
        status: 201,
        description: 'Message sent successfully',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('chatId', ParseIntPipe)),
    __param(2, Body('message')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "sendPatientChatMessage", null);
__decorate([
    Patch('chats/:chatId/messages/:messageId'),
    ApiOperation({
        summary: 'Edit your message within 10 minutes of sending',
    }),
    SwaggerResponse({
        status: 200,
        description: 'Message edited successfully',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('chatId', ParseIntPipe)),
    __param(2, Param('messageId', ParseIntPipe)),
    __param(3, Body('message')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Number, String]),
    __metadata("design:returntype", Promise)
], PatientsController.prototype, "editPatientChatMessage", null);
PatientsController = __decorate([
    ApiTags('Patients'),
    ApiBearerAuth(),
    Controller('api/patients'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PATIENT'),
    __metadata("design:paramtypes", [PatientsService])
], PatientsController);
export { PatientsController };
//# sourceMappingURL=patients.controller.js.map