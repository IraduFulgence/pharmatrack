import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import { FamilyService } from './family.service.js';
import { AddDependentDto, CreateFamilyDto, InviteMemberDto, UpdateDependentDto } from './dto/family.dto.js';
export declare class FamilyController {
    private readonly familyService;
    constructor(familyService: FamilyService);
    getFamily(user: JwtPayload): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    createFamily(user: JwtPayload, dto: CreateFamilyDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    addDependent(user: JwtPayload, dto: AddDependentDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    updateMember(user: JwtPayload, patientId: number, dto: UpdateDependentDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    removeMember(user: JwtPayload, patientId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    actAs(user: JwtPayload, patientId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    invite(user: JwtPayload, dto: InviteMemberDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    cancelInvitation(user: JwtPayload, invitationId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    accept(user: JwtPayload, invitationId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    decline(user: JwtPayload, invitationId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
}
