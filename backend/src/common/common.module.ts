import { Global, Module } from '@nestjs/common';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { DistributedRateLimitService } from './services/distributed-rate-limit.service';

@Global()
@Module({
  providers: [RateLimitGuard, DistributedRateLimitService],
  exports: [RateLimitGuard, DistributedRateLimitService],
})
export class CommonModule {}
