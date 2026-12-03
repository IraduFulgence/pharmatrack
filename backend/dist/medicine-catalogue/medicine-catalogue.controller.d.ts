import type { Response } from 'express';
import { MedicineCatalogueService } from './medicine-catalogue.service.js';
import { CatalogueMedicineDto, CreateCategoryDto, UpdateCatalogueMedicineDto } from './dto/catalogue.dto.js';
export declare class MedicineCatalogueController {
    private readonly catalogue;
    constructor(catalogue: MedicineCatalogueService);
    list(q?: string, categoryId?: string, scope?: string, page?: string, limit?: string): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    categories(): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    createCategory(dto: CreateCategoryDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    template(format: string, res: Response): void;
    preview(file: Express.Multer.File): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    import(file: Express.Multer.File): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    get(id: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    create(dto: CatalogueMedicineDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    update(id: number, dto: UpdateCatalogueMedicineDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
}
export declare class MedicineCategoriesController {
    private readonly catalogue;
    constructor(catalogue: MedicineCatalogueService);
    categories(): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
}
