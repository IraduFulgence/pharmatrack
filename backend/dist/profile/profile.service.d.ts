import { DatabaseService } from '../database/database.service.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class ProfileService {
    private readonly db;
    constructor(db: DatabaseService);
    private account;
    private columns;
    getOwnProfile(user: JwtPayload): Promise<any>;
    updateOwnProfile(user: JwtPayload, dto: UpdateProfileDto): Promise<any>;
}
