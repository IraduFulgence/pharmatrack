import { ProfileService } from './profile.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
export declare class ProfileController {
    private readonly profileService;
    constructor(profileService: ProfileService);
    getOwnProfile(user: JwtPayload): Promise<ApiResponse>;
    updateOwnProfile(user: JwtPayload, dto: UpdateProfileDto): Promise<ApiResponse>;
}
