import { Injectable } from '@nestjs/common';
import * as xlsx from 'xlsx';
import { UploadExcelQueryDto } from './dto/upload-excel-query.dto';
import { ParsedRow, RowError, UploadExcelResult } from './types';

function normalizeHeader(input: unknown, fallback: string): string {
  const raw = (input ?? '').toString().trim();
  if (!raw) return fallback;
  return raw
    .toLowerCase()
    .replace(/[\s\-]+/g, '_')
    .replace(/[^\w]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_{2,}/g, '_');
}

function coerceScalar(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return value.toISOString();

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return '';

    const upper = trimmed.toUpperCase();
    if (upper === 'TRUE') return true;
    if (upper === 'FALSE') return false;

    // 1,234.56 -> 1234.56
    const maybeNumber = trimmed.replace(/,/g, '');
    if (/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(maybeNumber)) {
      const n = Number(maybeNumber);
      if (Number.isFinite(n)) return n;
    }
    return trimmed;
  }

  return value;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNumberOrZero(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'string') {
    const n = Number(value.trim().replace(/,/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function isVoidedTransaction(row: ParsedRow): boolean {
  // Check if trx_type is "Void"
  const trxType = String(row['trx_type'] ?? row['trxType'] ?? row['trxtype'] ?? '').trim();
  if (trxType.toLowerCase() === 'void') {
    return true;
  }
  
  // Check if trx_type is "Payment" AND is_voided is TRUE
  if (trxType.toLowerCase() === 'payment') {
    const isVoided = row['is_voided'] ?? row['isVoided'] ?? row['isvoided'] ?? false;
    // Handle boolean, string "TRUE"/"FALSE", or number 1/0
    if (isVoided === true || isVoided === 1 || String(isVoided).toUpperCase() === 'TRUE') {
      return true;
    }
  }
  
  return false;
}

@Injectable()
export class ExcelService {
  async processExcel(
    file: { buffer: Buffer; originalname?: string; mimetype?: string },
    query: UploadExcelQueryDto,
    terminalMapFile?: { buffer: Buffer; originalname?: string; mimetype?: string },
    transferReportFile?: { buffer: Buffer; originalname?: string; mimetype?: string },
  ): Promise<UploadExcelResult> {
    const { sheetIndex = 0 } = query;

    const name = (file.originalname ?? '').toLowerCase();
    const mimetype = (file.mimetype ?? '').toLowerCase();
    const isCsv =
      name.endsWith('.csv') ||
      mimetype === 'text/csv' ||
      mimetype === 'application/csv' ||
      mimetype === 'application/vnd.ms-excel';

    const workbook = isCsv
      ? xlsx.read(file.buffer.toString('utf8'), {
        type: 'string',
        raw: true,
        cellDates: true,
        FS: ',',
      })
      : xlsx.read(file.buffer, {
        type: 'buffer',
        cellDates: true,
        raw: true,
      });

    if (!workbook.SheetNames?.length) {
      return { sheetName: '', rows: [], errors: [{ rowNumber: 0, message: 'Workbook is empty' }] };
    }

    const sheetName = workbook.SheetNames[sheetIndex] ?? workbook.SheetNames[0]!;
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      return {
        sheetName,
        rows: [],
        errors: [{ rowNumber: 0, message: `Sheet not found at index ${sheetIndex}` }],
      };
    }

    let rows = this.sheetToRows(sheet);
    const errors: RowError[] = [];

    // Process transfer report if provided - use only transfer report rows, main file only for terminal_id lookup
    let voidedRows: ParsedRow[] = [];
    if (transferReportFile) {
      const transferRows = this.parseTransferReport(transferReportFile, query);
      const { matchedRows, voidedRows: voided } = this.matchTransferReportToMainFile(
        transferRows,
        rows,
        query,
        errors,
      );
      // Only use transfer report rows - main file is only used for terminal_id lookup
      // All transaction data (gross, vat, fees, net) comes from transfer report
      // Voided transactions are excluded from calculations
      rows = matchedRows;
      voidedRows = voided;
    } else {
      // When processing main file directly, filter out voided transactions
      const nonVoidedRows: ParsedRow[] = [];
      for (const row of rows) {
        if (isVoidedTransaction(row)) {
          voidedRows.push({ ...row, __isVoided: true });
        } else {
          nonVoidedRows.push(row);
        }
      }
      rows = nonVoidedRows;
    }

    const taskSet = new Set(query.tasks ?? ['validate', 'transform', 'summary']);

    if (taskSet.has('validate')) {
      this.validateRequiredColumns(rows, query.required, errors, query.maxErrors ?? 200);
    }

    if (taskSet.has('transform')) {
      this.transformRows(rows);
    }

    const result: UploadExcelResult = { sheetName, rows, errors };
    if (voidedRows.length > 0) {
      result.voidedRows = voidedRows;
    }

    if (taskSet.has('summary')) {
      const terminalMap = terminalMapFile ? this.parseTerminalMap(terminalMapFile) : undefined;
      result.summary = this.summarize(rows, query, terminalMap);
    }

    if ((query.maxErrors ?? 200) >= 0 && result.errors.length > (query.maxErrors ?? 200)) {
      result.errors = result.errors.slice(0, query.maxErrors ?? 200);
    }

    return result;
  }

  buildSummaryXlsx(result: UploadExcelResult): Buffer {
    const perTerminal = result.summary?.perTerminal ?? [];
    const rows = perTerminal.map((t) => ({
      terminal_id: t.terminalId,
      terminal_name: t.terminalName ?? '',
      gross_amount: t.grossAmount,
      vat: t.vat,
      fees: t.fees,
      net_amount: t.netAmount,
      fees_percent: t.feesPercentOfGross ?? '',
    }));

    // Create workbook and worksheet
    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(rows);

    // Set column order
    const columnOrder = [
      'terminal_id',
      'terminal_name',
      'gross_amount',
      'vat',
      'fees',
      'net_amount',
      'fees_percent',
    ];
    worksheet['!cols'] = columnOrder.map(() => ({ wch: 15 }));

    xlsx.utils.book_append_sheet(workbook, worksheet, 'Summary');

    // Convert to buffer
    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  private parseTerminalMap(file: { buffer: Buffer; originalname?: string; mimetype?: string }) {
    const name = (file.originalname ?? '').toLowerCase();
    const mimetype = (file.mimetype ?? '').toLowerCase();
    const isCsv =
      name.endsWith('.csv') ||
      mimetype === 'text/csv' ||
      mimetype === 'application/csv' ||
      mimetype === 'application/vnd.ms-excel';

    const workbook = isCsv
      ? xlsx.read(file.buffer.toString('utf8'), {
        type: 'string',
        raw: true,
        cellDates: true,
        FS: ',',
      })
      : xlsx.read(file.buffer, {
        type: 'buffer',
        cellDates: true,
        raw: true,
      });

    const sheetName = workbook.SheetNames?.[0];
    if (!sheetName) return new Map<string, string>();
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return new Map<string, string>();

    const grid = xlsx.utils.sheet_to_json(sheet, {
      header: 1,
      defval: null,
      raw: true,
      blankrows: false,
    }) as unknown[][];

    if (!grid.length) return new Map<string, string>();

    // Expected: 2 columns. We ignore header presence and just read all non-empty pairs.
    const map = new Map<string, string>();
    for (let i = 0; i < grid.length; i++) {
      const row = grid[i] ?? [];
      const id = row[0] === null || row[0] === undefined ? '' : String(row[0]).trim();
      const name = row[1] === null || row[1] === undefined ? '' : String(row[1]).trim();
      if (!id || !name) continue;
      // Common case: first row is header like "terminal_id, name"
      if (i === 0 && id.toLowerCase().includes('terminal') && name.toLowerCase().includes('name')) {
        continue;
      }
      map.set(id, name);
    }

    return map;
  }

  private parseTransferReport(
    file: { buffer: Buffer; originalname?: string; mimetype?: string },
    query: UploadExcelQueryDto,
  ): ParsedRow[] {
    const name = (file.originalname ?? '').toLowerCase();
    const mimetype = (file.mimetype ?? '').toLowerCase();
    const isCsv =
      name.endsWith('.csv') ||
      mimetype === 'text/csv' ||
      mimetype === 'application/csv' ||
      mimetype === 'application/vnd.ms-excel';

    const workbook = isCsv
      ? xlsx.read(file.buffer.toString('utf8'), {
        type: 'string',
        raw: true,
        cellDates: true,
        FS: ',',
      })
      : xlsx.read(file.buffer, {
        type: 'buffer',
        cellDates: true,
        raw: true,
      });

    const sheetName = workbook.SheetNames?.[0];
    if (!sheetName) return [];
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return [];

    return this.sheetToRows(sheet);
  }

  private matchTransferReportToMainFile(
    transferRows: ParsedRow[],
    mainRows: ParsedRow[],
    query: UploadExcelQueryDto,
    errors: RowError[],
  ): { matchedRows: ParsedRow[]; voidedRows: ParsedRow[] } {
    // Use same column names as main file (rest are same)
    const transferIdCol = query.transferIdColumn ?? 'id';
    const mainIdCol = query.mainIdColumn ?? 'id';
    const mainGrossCol = query.grossAmountColumn ?? 'converted_gross_amount';
    const mainVatCol = query.vatColumn ?? 'vat';
    const mainFeesCol = query.feesColumn ?? 'fees';
    const mainTerminalIdCol = query.terminalIdColumn ?? 'terminal_id';
    
    // Transfer report uses same column names for vat and fees
    // Net amount is calculated from gross - vat - fees in main file
    // But transfer report already has net, so we need to get it from transfer report
    // Since columns are the same, we can use mainVatCol and mainFeesCol for transfer report too

    // Build a lookup map: main file ID -> main file row
    const mainRowMap = new Map<string, { row: ParsedRow; index: number }>();
    for (let j = 0; j < mainRows.length; j++) {
      const mainRow = mainRows[j]!;
      const mainId = mainRow[mainIdCol];
      if (mainId !== null && mainId !== undefined && mainId !== '') {
        const idKey = String(mainId).trim();
        if (idKey) {
          // If duplicate IDs exist, keep the first one
          if (!mainRowMap.has(idKey)) {
            mainRowMap.set(idKey, { row: mainRow, index: j });
          }
        }
      }
    }

    const matchedRows: ParsedRow[] = [];
    const voidedRows: ParsedRow[] = [];

    for (let i = 0; i < transferRows.length; i++) {
      const transferRow = transferRows[i]!;
      
      // Check if this transaction is voided
      if (isVoidedTransaction(transferRow)) {
        // Still try to get terminal_id for voided transactions (for display purposes)
        const transferId = transferRow[transferIdCol];
        if (transferId !== null && transferId !== undefined && transferId !== '') {
          const idKey = String(transferId).trim();
          const mainMatch = mainRowMap.get(idKey);
          if (mainMatch) {
            const voidedRow: ParsedRow = {
              ...transferRow,
              [mainTerminalIdCol]: mainMatch.row[mainTerminalIdCol],
              __fromTransferReport: true,
              __matchedMainRowNumber: mainMatch.row.__rowNumber,
              __isVoided: true,
            };
            voidedRows.push(voidedRow);
          } else {
            // Voided transaction without terminal_id match - still add to voided list
            const voidedRow: ParsedRow = {
              ...transferRow,
              __isVoided: true,
            };
            voidedRows.push(voidedRow);
          }
        } else {
          // Voided transaction without ID - still add to voided list
          const voidedRow: ParsedRow = {
            ...transferRow,
            __isVoided: true,
          };
          voidedRows.push(voidedRow);
        }
        continue; // Skip voided transactions from regular processing
      }
      
      const transferId = transferRow[transferIdCol];
      // Transfer report has net_amount, vat, fees (rest are same column names)
      // Use same column names for vat and fees
      const transferVat = toNumberOrZero(transferRow[mainVatCol]);
      const transferFees = toNumberOrZero(transferRow[mainFeesCol]);
      // Transfer report has net_amount (not gross_amount)
      const transferNet = toNumberOrZero(transferRow['net_amount'] ?? transferRow['net'] ?? 0);
      // Calculate gross from net + vat + fees
      const expectedGross = transferNet + transferVat + transferFees;

      // Find matching row in main file by ID to get terminal_id
      if (transferId === null || transferId === undefined || transferId === '') {
        const transferRowNumber = (typeof transferRow.__rowNumber === 'number' ? transferRow.__rowNumber : i + 2);
        errors.push({
          rowNumber: transferRowNumber,
          message: `Transfer report row missing ID field (${transferIdCol}) - cannot lookup terminal_id`,
        });
        continue;
      }

      const idKey = String(transferId).trim();
      const mainMatch = mainRowMap.get(idKey);

      if (mainMatch) {
        // Create merged row with terminal_id from main file and all amounts from transfer report
        // Main file is only used for terminal_id lookup, all transaction data comes from transfer report
        const matchedRow: ParsedRow = {
          ...transferRow,
          [mainTerminalIdCol]: mainMatch.row[mainTerminalIdCol],
          [mainGrossCol]: expectedGross, // Calculate gross from net + vat + fees
          [mainVatCol]: transferVat,
          [mainFeesCol]: transferFees,
          // Mark as from transfer report
          __fromTransferReport: true,
          __matchedMainRowNumber: mainMatch.row.__rowNumber,
        };
        matchedRows.push(matchedRow);
      } else {
        // No match found - skip this row (cannot get terminal_id without main file match)
        const transferRowNumber = (typeof transferRow.__rowNumber === 'number' ? transferRow.__rowNumber : i + 2);
        errors.push({
          rowNumber: transferRowNumber,
          message: `Transfer report row with ID "${idKey}" could not be matched to main file - skipped (terminal_id lookup required)`,
        });
      }
    }

    return { matchedRows, voidedRows };
  }

  private sheetToRows(sheet: xlsx.WorkSheet): ParsedRow[] {
    // 2D array: first row is headers
    const grid = xlsx.utils.sheet_to_json(sheet, {
      header: 1,
      defval: null,
      raw: true,
      blankrows: false,
    }) as unknown[][];

    if (!grid.length) return [];

    const headerRow = grid[0] ?? [];
    const headers = headerRow.map((h, idx) => normalizeHeader(h, `col_${idx + 1}`));

    const dataRows = grid.slice(1);
    return dataRows.map((cells, dataIdx) => {
      const obj: ParsedRow = {};
      // Preserve original Excel row number for UI debugging / highlighting.
      // Header is row 1, first data row is row 2.
      obj.__rowNumber = dataIdx + 2;
      for (let i = 0; i < headers.length; i++) {
        const key = headers[i]!;
        obj[key] = coerceScalar(cells?.[i]);
      }
      return obj;
    });
  }

  private validateRequiredColumns(
    rows: ParsedRow[],
    required: string[] | undefined,
    errors: RowError[],
    maxErrors: number,
  ) {
    if (!required?.length) return;

    for (let i = 0; i < rows.length; i++) {
      if (maxErrors >= 0 && errors.length >= maxErrors) return;
      const row = rows[i]!;
      for (const col of required) {
        if (maxErrors >= 0 && errors.length >= maxErrors) return;
        if (!isObject(row)) continue;
        const v = row[col];
        const missing = v === null || v === undefined || v === '';
        if (missing) {
          // Row number in Excel is i + 2 because row 1 is header
          errors.push({ rowNumber: i + 2, message: `Missing required column: ${col}` });
        }
      }
    }
  }

  private transformRows(rows: ParsedRow[]) {
    for (const row of rows) {
      for (const [k, v] of Object.entries(row)) {
        // trim strings after initial coercion
        if (typeof v === 'string') row[k] = v.trim();
      }
    }
  }

  private summarize(rows: ParsedRow[], query: UploadExcelQueryDto, terminalMap?: Map<string, string>) {
    const amountColumn = query.amountColumn ?? 'amount';

    let amountSum = 0;
    let amountFound = false;

    for (const row of rows) {
      const v = row[amountColumn];
      if (typeof v === 'number' && Number.isFinite(v)) {
        amountSum += v;
        amountFound = true;
      } else if (typeof v === 'string') {
        const n = Number(v.replace(/,/g, ''));
        if (Number.isFinite(n)) {
          amountSum += n;
          amountFound = true;
        }
      }
    }

    const perTerminal = this.summarizePerTerminal(rows, query, terminalMap);

    return {
      rowCount: rows.length,
      amountColumn,
      amountSum: amountFound ? amountSum : undefined,
      perTerminal: perTerminal.length ? perTerminal : undefined,
    };
  }

  private summarizePerTerminal(
    rows: ParsedRow[],
    query: UploadExcelQueryDto,
    terminalMap?: Map<string, string>,
  ) {
    const terminalIdColumn = query.terminalIdColumn ?? 'terminal_id';
    const grossColumn = query.grossAmountColumn ?? 'converted_gross_amount';
    const vatColumn = query.vatColumn ?? 'vat';
    const feesColumn = query.feesColumn ?? 'fees';

    const groupBy = query.groupBy ?? 'id';

    // Build lookup for rank (0-based index in terminalMap keys)
    const rankMap = new Map<string, number>();
    if (terminalMap) {
      let i = 0;
      for (const k of terminalMap.keys()) {
        rankMap.set(k, i++);
      }
    }

    const map = new Map<
      string,
      {
        terminalIds: Set<string>;
        grossAmount: number;
        vat: number;
        fees: number;
        netAmount: number;
        terminalName?: string;
        minRank: number; // lowest rank of any terminal in this group
      }
    >();

    for (const row of rows) {
      const terminalRaw = row[terminalIdColumn];
      const terminalId = terminalRaw === null || terminalRaw === undefined ? '' : String(terminalRaw);
      if (!terminalId) continue;

      const gross = toNumberOrZero(row[grossColumn]);
      const vat = toNumberOrZero(row[vatColumn]);
      const fees = toNumberOrZero(row[feesColumn]);
      const net = gross - vat - fees;

      const terminalName = terminalMap?.get(terminalId) ?? '';

      // key is either terminalId or terminalName based on groupBy
      const key = groupBy === 'name' ? (terminalName || terminalId) : terminalId;
      const rank = rankMap.get(terminalId) ?? Number.MAX_SAFE_INTEGER;

      const agg = map.get(key) ?? {
        terminalIds: new Set(),
        grossAmount: 0,
        vat: 0,
        fees: 0,
        netAmount: 0,
        terminalName: groupBy === 'name' ? key : terminalName,
        minRank: Number.MAX_SAFE_INTEGER
      };

      agg.terminalIds.add(terminalId);
      agg.grossAmount += gross;
      agg.vat += vat;
      agg.fees += fees;
      agg.netAmount += net;
      if (rank < agg.minRank) agg.minRank = rank;

      // If grouping by ID, ensure we keep the name populated
      if (groupBy === 'id') {
        agg.terminalName = terminalName;
      }

      map.set(key, agg);
    }

    const out = Array.from(map.values()).map((agg) => {
      const feesPercentOfGross =
        agg.grossAmount !== 0 ? (agg.fees / agg.grossAmount) * 100 : undefined;

      // When grouping by name, terminalId field becomes a comma-separated list of IDs
      // Sort IDs by rank then alphanumerically
      const ids = Array.from(agg.terminalIds);
      ids.sort((idA, idB) => {
        const rA = rankMap.get(idA) ?? Number.MAX_SAFE_INTEGER;
        const rB = rankMap.get(idB) ?? Number.MAX_SAFE_INTEGER;
        if (rA !== rB) return rA - rB;
        return idA.localeCompare(idB);
      });
      const terminalId = ids.join(', ');

      return {
        terminalId,
        terminalName: agg.terminalName,
        grossAmount: agg.grossAmount,
        vat: agg.vat,
        fees: agg.fees,
        netAmount: agg.netAmount,
        feesPercentOfGross,
        minRank: agg.minRank
      };
    });

    // 1. Sort by minRank (if valid rank exists i.e. < MAX)
    // 2. Then by grossAmount desc
    // 3. Then by terminalName asc (or terminalId)

    out.sort((a, b) => {
      // If either has a valid rank from map, prioritize rank
      if (a.minRank !== Number.MAX_SAFE_INTEGER || b.minRank !== Number.MAX_SAFE_INTEGER) {
        if (a.minRank !== b.minRank) return a.minRank - b.minRank;
      }

      // Fallback: gross amount desc
      const grossDiff = b.grossAmount - a.grossAmount;
      if (grossDiff !== 0) return grossDiff;

      // Fallback: terminalName/Id asc
      const nameA = a.terminalName || a.terminalId || '';
      const nameB = b.terminalName || b.terminalId || '';
      return nameA.localeCompare(nameB);
    });

    // Remove internal minRank field before returning to match previous interface implicit return type?
    // Actually the return type is inferred or defined in previous code. strict return type wasn't enforced.
    // But let's keep it clean.
    return out.map(({ minRank, ...rest }) => rest);
  }
}
