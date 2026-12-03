import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { AddDependentDto, CreateFamilyDto, InviteMemberDto, UpdateDependentDto } from './dto/family.dto.js';
export declare class FamilyService {
    private readonly db;
    private readonly jwtService;
    constructor(db: DatabaseService, jwtService: JwtService);
    private membershipOf;
    private requireManager;
    private requireMemberOf;
    private checkDateOfBirth;
    private assertNationalIdFree;
    getFamily(patientId: number): Promise<ApiResponse>;
    createFamily(patientId: number, dto: CreateFamilyDto): Promise<ApiResponse>;
    addDependent(managerId: number, dto: AddDependentDto): Promise<ApiResponse>;
    updateDependent(managerId: number, targetId: number, dto: UpdateDependentDto): Promise<ApiResponse>;
    removeMember(actorId: number, targetId: number): Promise<ApiResponse>;
    invite(managerId: number, dto: InviteMemberDto): Promise<ApiResponse>;
    cancelInvitation(managerId: number, invitationId: number): Promise<ApiResponse>;
    respondToInvitation(patientId: number, invitationId: number, accept: boolean): Promise<ApiResponse>;
    actAs(user: JwtPayload, targetId: number): Promise<ApiResponse>;
}
