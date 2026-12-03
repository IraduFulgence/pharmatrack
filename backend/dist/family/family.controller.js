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
import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { FamilyService } from './family.service.js';
import { AddDependentDto, CreateFamilyDto, InviteMemberDto, UpdateDependentDto } from './dto/family.dto.js';
let FamilyController = class FamilyController {
    familyService;
    constructor(familyService) {
        this.familyService = familyService;
    }
    getFamily(user) {
        return this.familyService.getFamily(Number(user.sub));
    }
    createFamily(user, dto) {
        return this.familyService.createFamily(Number(user.sub), dto);
    }
    addDependent(user, dto) {
        return this.familyService.addDependent(Number(user.sub), dto);
    }
    updateMember(user, patientId, dto) {
        return this.familyService.updateDependent(Number(user.sub), patientId, dto);
    }
    removeMember(user, patientId) {
        return this.familyService.removeMember(Number(user.sub), patientId);
    }
    actAs(user, patientId) {
        return this.familyService.actAs(user, patientId);
    }
    invite(user, dto) {
        return this.familyService.invite(Number(user.sub), dto);
    }
    cancelInvitation(user, invitationId) {
        return this.familyService.cancelInvitation(Number(user.sub), invitationId);
    }
    accept(user, invitationId) {
        return this.familyService.respondToInvitation(Number(user.sub), invitationId, true);
    }
    decline(user, invitationId) {
        return this.familyService.respondToInvitation(Number(user.sub), invitationId, false);
    }
};
__decorate([
    Get(),
    ApiOperation({ summary: 'My family, its members and pending invitations' }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "getFamily", null);
__decorate([
    Post(),
    ApiOperation({ summary: 'Create a family (family head or spouse)' }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateFamilyDto]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "createFamily", null);
__decorate([
    Post('members'),
    ApiOperation({ summary: 'Add a dependent with no account of their own (e.g. a child)' }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, AddDependentDto]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "addDependent", null);
__decorate([
    Patch('members/:patientId'),
    ApiOperation({ summary: "Edit a dependent's details or a member's relationship" }),
    __param(0, CurrentUser()),
    __param(1, Param('patientId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, UpdateDependentDto]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "updateMember", null);
__decorate([
    Delete('members/:patientId'),
    ApiOperation({ summary: 'Remove a member, or leave the family (your own ID)' }),
    __param(0, CurrentUser()),
    __param(1, Param('patientId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "removeMember", null);
__decorate([
    Post('members/:patientId/act'),
    ApiOperation({ summary: 'Get a session to act for a family member' }),
    __param(0, CurrentUser()),
    __param(1, Param('patientId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "actAs", null);
__decorate([
    Post('invitations'),
    ApiOperation({ summary: 'Invite an adult who already has an account' }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, InviteMemberDto]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "invite", null);
__decorate([
    Delete('invitations/:invitationId'),
    ApiOperation({ summary: 'Cancel an invitation you sent' }),
    __param(0, CurrentUser()),
    __param(1, Param('invitationId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "cancelInvitation", null);
__decorate([
    Post('invitations/:invitationId/accept'),
    ApiOperation({ summary: 'Accept an invitation to join a family' }),
    __param(0, CurrentUser()),
    __param(1, Param('invitationId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "accept", null);
__decorate([
    Post('invitations/:invitationId/decline'),
    ApiOperation({ summary: 'Decline an invitation to join a family' }),
    __param(0, CurrentUser()),
    __param(1, Param('invitationId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], FamilyController.prototype, "decline", null);
FamilyController = __decorate([
    ApiTags('Family'),
    ApiBearerAuth(),
    Controller('api/family'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PATIENT'),
    __metadata("design:paramtypes", [FamilyService])
], FamilyController);
export { FamilyController };
//# sourceMappingURL=family.controller.js.map