import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

/**
 * Public liveness endpoint (explicitly exempt from auth per SECURITY_STANDARDS.md).
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'API liveness check' })
  check(): { status: 'ok'; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'student-assessment-api',
      timestamp: new Date().toISOString(),
    };
  }
}
