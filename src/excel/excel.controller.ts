import {
  BadRequestException,
  Controller,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { UploadExcelQueryDto } from './dto/upload-excel-query.dto';
import { ExcelService } from './excel.service';

const uploadInterceptor = FileFieldsInterceptor(
  [
    { name: 'file', maxCount: 1 },
    { name: 'terminalMap', maxCount: 1 },
    { name: 'transferReport', maxCount: 1 },
  ],
  {
    storage: memoryStorage(),
    limits: {
      fileSize: 25 * 1024 * 1024, // 25MB
    },
    fileFilter: (_req, file, cb) => {
      const name = file.originalname.toLowerCase();
      const mimetype = (file.mimetype ?? '').toLowerCase();
      const ok =
        name.endsWith('.xlsx') ||
        name.endsWith('.csv') ||
        mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        mimetype === 'text/csv' ||
        mimetype === 'application/csv' ||
        mimetype === 'application/vnd.ms-excel';
      cb(ok ? null : new BadRequestException('Only .xlsx or .csv files are supported'), ok);
    },
  },
);

@Controller('excel')
export class ExcelController {
  constructor(private readonly excelService: ExcelService) { }

  @Post('upload')
  @UseInterceptors(uploadInterceptor)
  async upload(
    @UploadedFiles()
    files: {
      file?: Express.Multer.File[];
      terminalMap?: Express.Multer.File[];
      transferReport?: Express.Multer.File[];
    },
    @Query() query: UploadExcelQueryDto,
  ) {
    const file = files?.file?.[0];
    const terminalMap = files?.terminalMap?.[0];
    const transferReport = files?.transferReport?.[0];
    if (!file) throw new BadRequestException('Missing multipart field: file');
    if (!file.buffer?.length) throw new BadRequestException('Empty file');
    return await this.excelService.processExcel(
      { buffer: file.buffer, originalname: file.originalname, mimetype: file.mimetype },
      query,
      terminalMap
        ? {
          buffer: terminalMap.buffer,
          originalname: terminalMap.originalname,
          mimetype: terminalMap.mimetype,
        }
        : undefined,
      transferReport
        ? {
          buffer: transferReport.buffer,
          originalname: transferReport.originalname,
          mimetype: transferReport.mimetype,
        }
        : undefined,
    );
  }

  @Post('download')
  @UseInterceptors(uploadInterceptor)
  async download(
    @UploadedFiles()
    files: {
      file?: Express.Multer.File[];
      terminalMap?: Express.Multer.File[];
      transferReport?: Express.Multer.File[];
    },
    @Query() query: UploadExcelQueryDto,
    @Res() res: Response,
  ) {
    const file = files?.file?.[0];
    const terminalMap = files?.terminalMap?.[0];
    const transferReport = files?.transferReport?.[0];
    if (!file) throw new BadRequestException('Missing multipart field: file');
    if (!file.buffer?.length) throw new BadRequestException('Empty file');

    // Ensure summary is computed for download.
    const q: UploadExcelQueryDto = {
      ...query,
      groupBy: query.groupBy,
      tasks: Array.from(new Set([...(query.tasks ?? []), 'summary'])) as Array<
        'validate' | 'transform' | 'summary'
      >,
    };

    const result = await this.excelService.processExcel(
      { buffer: file.buffer, originalname: file.originalname, mimetype: file.mimetype },
      q,
      terminalMap
        ? {
          buffer: terminalMap.buffer,
          originalname: terminalMap.originalname,
          mimetype: terminalMap.mimetype,
        }
        : undefined,
      transferReport
        ? {
          buffer: transferReport.buffer,
          originalname: transferReport.originalname,
          mimetype: transferReport.mimetype,
        }
        : undefined,
    );

    const out = this.excelService.buildSummaryXlsx(result);

    const filename = `pos_summary_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(out);
  }
}


