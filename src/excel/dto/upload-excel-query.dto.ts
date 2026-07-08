import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

function splitCsv(value: unknown): string[] | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export class UploadExcelQueryDto {
  /**
   * Comma-separated tasks to run.
   * Supported: validate, transform, summary
   */
  @IsOptional()
  @Transform(({ value }) => splitCsv(value) ?? ['validate', 'transform', 'summary'])
  @IsIn(['validate', 'transform', 'summary'], { each: true })
  tasks: Array<'validate' | 'transform' | 'summary'> = ['validate', 'transform', 'summary'];

  /**
   * Optional comma-separated list of required columns (after header normalization).
   * Example: required=amount,created_at,merchant_id
   */
  @IsOptional()
  @Transform(({ value }) => splitCsv(value))
  required?: string[];

  /**
   * Column name to use for amount aggregation in the summary.
   * Default: amount
   */
  @IsOptional()
  @IsString()
  amountColumn?: string = 'amount';

  /**
   * Terminal summary columns (defaults match your export).
   */
  @IsOptional()
  @IsString()
  terminalIdColumn?: string = 'terminal_id';

  @IsOptional()
  @IsString()
  grossAmountColumn?: string = 'converted_gross_amount';

  @IsOptional()
  @IsString()
  vatColumn?: string = 'vat';

  @IsOptional()
  @IsString()
  feesColumn?: string = 'fees';

  /**
   * ID column for matching transfer report to main file.
   * Both columns should contain the same transaction identifier.
   */
  @IsOptional()
  @IsString()
  transferIdColumn?: string = 'id';

  @IsOptional()
  @IsString()
  mainIdColumn?: string = 'id';

  /**
   * Sheet index (0-based). Default: 0 (first sheet).
   */
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(0)
  @Max(50)
  sheetIndex?: number = 0;

  /**
   * Max errors to return (to avoid huge responses).
   */
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(0)
  @Max(5000)
  maxErrors?: number = 200;
  /**
   * Grouping mode for the summary.
   * Default: 'id'
   */
  @IsOptional()
  @IsIn(['id', 'name'])
  groupBy?: 'id' | 'name' = 'id';
}


