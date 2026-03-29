import { Module } from '@nestjs/common';
import { DeliverablesController, DeliverableStandaloneController } from './deliverables.controller';
import { DeliverablesService } from './deliverables.service';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  controllers: [DeliverablesController, DeliverableStandaloneController],
  providers: [DeliverablesService],
  exports: [DeliverablesService],
})
export class DeliverablesModule {}
