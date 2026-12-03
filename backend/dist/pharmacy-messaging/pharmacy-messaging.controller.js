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
import { Controller, Get, Post, Param, ParseIntPipe, Body, UseGuards, } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, } from '@nestjs/swagger';
import { PharmacyMessagingService } from './pharmacy-messaging.service.js';
import { SendPharmacyMessageDto } from './dto/send-pharmacy-message.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
let PharmacyMessagingController = class PharmacyMessagingController {
    messagingService;
    constructor(messagingService) {
        this.messagingService = messagingService;
    }
    async getConversations(user) {
        return this.messagingService.getConversations(user);
    }
    async getConversationMessages(user, chatId) {
        return this.messagingService.getConversationMessages(user, chatId);
    }
    async sendMessage(user, chatId, dto) {
        return this.messagingService.sendMessage(user, chatId, dto.message);
    }
};
__decorate([
    Get('conversations'),
    ApiOperation({
        summary: 'Get all patient conversations for the authenticated pharmacy',
    }),
    ApiResponse({
        status: 200,
        description: 'Pharmacy conversations retrieved successfully.',
    }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PharmacyMessagingController.prototype, "getConversations", null);
__decorate([
    Get('conversations/:chatId'),
    ApiOperation({
        summary: 'Get messages in a patient conversation',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('chatId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PharmacyMessagingController.prototype, "getConversationMessages", null);
__decorate([
    Post('conversations/:chatId'),
    ApiOperation({
        summary: 'Send a reply to a patient conversation',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('chatId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, SendPharmacyMessageDto]),
    __metadata("design:returntype", Promise)
], PharmacyMessagingController.prototype, "sendMessage", null);
PharmacyMessagingController = __decorate([
    ApiTags('Pharmacy Messaging'),
    ApiBearerAuth(),
    Controller('api/pharmacy/messages'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'SALES_OFFICER', 'PHARMACIST'),
    __metadata("design:paramtypes", [PharmacyMessagingService])
], PharmacyMessagingController);
export { PharmacyMessagingController };
//# sourceMappingURL=pharmacy-messaging.controller.js.map