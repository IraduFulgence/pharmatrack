var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var HttpExceptionFilter_1;
import { Catch, HttpException, HttpStatus, Logger, } from '@nestjs/common';
let HttpExceptionFilter = HttpExceptionFilter_1 = class HttpExceptionFilter {
    logger = new Logger(HttpExceptionFilter_1.name);
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';
        let errors = undefined;
        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();
            if (typeof exceptionResponse === 'string') {
                message = exceptionResponse;
            }
            else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
                const resp = exceptionResponse;
                if (Array.isArray(resp.message)) {
                    message = 'Validation failed.';
                    errors = {};
                    for (const err of resp.message) {
                        if (typeof err === 'string') {
                            const words = err.split(' ');
                            const field = words[0] ? words[0].replace(/[^a-zA-Z0-9]/g, '') : 'general';
                            const fieldKey = field ? field.charAt(0).toLowerCase() + field.slice(1) : 'general';
                            if (!errors[fieldKey]) {
                                errors[fieldKey] = err;
                            }
                        }
                        else if (typeof err === 'object' && err !== null && err.property) {
                            const constraints = err.constraints
                                ? Object.values(err.constraints).join(', ')
                                : 'Invalid value';
                            errors[err.property] = constraints;
                        }
                    }
                }
                else if (resp.errors && typeof resp.errors === 'object') {
                    message = resp.message || 'Validation failed.';
                    errors = resp.errors;
                }
                else {
                    message = resp.message || exception.message;
                }
            }
        }
        else if (exception instanceof Error) {
            this.logger.error(`Unhandled error: ${exception.message}`, exception.stack);
            message = 'An unexpected error occurred. Please try again later.';
        }
        if (status === HttpStatus.TOO_MANY_REQUESTS) {
            message = 'Too many requests. Please try again later.';
        }
        const errorResponse = {
            success: false,
            message,
        };
        if (errors && Object.keys(errors).length > 0) {
            errorResponse.errors = errors;
        }
        response.status(status).json(errorResponse);
    }
};
HttpExceptionFilter = HttpExceptionFilter_1 = __decorate([
    Catch()
], HttpExceptionFilter);
export { HttpExceptionFilter };
//# sourceMappingURL=http-exception.filter.js.map