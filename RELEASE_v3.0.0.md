# Release v3.0.0

## POS Summary Application - Version 3.0.0

### What's New

#### 🎉 Transfer Report Support
- Upload a third Excel file called "transferReport" containing transactions with net_amount, VAT, and fees
- Automatic ID-based matching to main POS file to get terminal_id
- Smart merging prevents double-counting of transactions
- Transfer report becomes the source of truth for matched transactions

#### 📊 XLSX Export
- All exports now generate proper Excel (.xlsx) files instead of CSV
- Better formatting and Excel compatibility
- Improved data presentation

#### 👥 Grouped Terminal View
- When grouping terminals by name, click on grouped rows to see combined transactions
- View all transactions from multiple terminals in one table
- Full search, filter, and pagination support

### Installation

#### From Source
```bash
npm install
npm run build
npm start
```

#### Windows Executable
Download `pos_summary-win-x64.exe` from the release package and run it.

### Usage

#### Basic Upload
```bash
curl -X POST "http://localhost:3000/excel/upload?tasks=summary&terminalIdColumn=terminal_id&grossAmountColumn=converted_gross_amount&vatColumn=vat&feesColumn=fees" \
  -F "file=@pos_export.xlsx" \
  -F "terminalMap=@terminal_map.xlsx" \
  -F "transferReport=@transfer_report.xlsx"
```

#### With Transfer Report Matching
The transfer report should have:
- An ID column (default: `id`) that matches the main file's ID column
- `net_amount` column
- `vat` column (same name as main file)
- `fees` column (same name as main file)

The system will:
1. Match transfer report rows to main file rows by ID
2. Extract terminal_id from matched main file rows
3. Use transfer report amounts (net, VAT, fees)
4. Calculate gross = net + VAT + fees
5. Remove matched main file rows to prevent double-counting

### Configuration

#### Query Parameters
- `transferIdColumn`: ID column name in transfer report (default: `id`)
- `mainIdColumn`: ID column name in main file (default: `id`)
- `terminalIdColumn`: Terminal ID column (default: `terminal_id`)
- `grossAmountColumn`: Gross amount column (default: `converted_gross_amount`)
- `vatColumn`: VAT column (default: `vat`)
- `feesColumn`: Fees column (default: `fees`)

### Breaking Changes
- Export format changed from CSV to XLSX
- Transfer report column parameters removed (now uses same names as main file)

### Migration Guide
If you were using CSV exports, update your scripts to handle `.xlsx` files instead.

### Network Access
The server now listens on all interfaces (0.0.0.0) by default. For WSL2 users, see `WSL2_PORT_FORWARDING.md` for network setup instructions.

### Files Changed
- `src/excel/excel.service.ts` - Added transfer report processing
- `src/excel/excel.controller.ts` - Added transferReport file field
- `src/excel/dto/upload-excel-query.dto.ts` - Added ID matching parameters
- `src/ui/ui.controller.ts` - Added grouped terminal view support
- `src/main.ts` - Updated to listen on all interfaces

### Known Issues
- None

### Support
For issues or questions, please refer to the README.md file.




