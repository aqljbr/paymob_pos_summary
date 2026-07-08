export type ParsedRow = Record<string, unknown>;

export type RowError = {
  rowNumber: number; // 1-based, excluding header (i.e. first data row is 2 in Excel)
  message: string;
};

export type UploadExcelResult = {
  sheetName: string;
  rows: ParsedRow[];
  voidedRows?: ParsedRow[]; // Transactions that are voided (excluded from calculations)
  errors: RowError[];
  summary?: {
    rowCount: number;
    amountColumn?: string;
    amountSum?: number;
    perTerminal?: Array<{
      terminalId: string;
      terminalName?: string;
      grossAmount: number;
      vat: number;
      fees: number;
      netAmount: number;
      feesPercentOfGross?: number;
    }>;
  };
};


