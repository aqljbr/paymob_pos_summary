import { Module } from '@nestjs/common';
import { ExcelModule } from './excel/excel.module';
import { HealthController } from './health/health.controller';
import { UiController } from './ui/ui.controller';

@Module({
  imports: [ExcelModule],
  controllers: [HealthController, UiController],
})
export class AppModule {}


