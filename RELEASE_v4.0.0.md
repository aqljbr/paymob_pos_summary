# Release v4.0.0

## POS Summary Application - Version 4.0.0

### What's New

#### 🎉 New Features
- TBD

#### 📊 Improvements
- TBD

#### 🐛 Bug Fixes
- TBD

### Installation

#### From Source
```bash
npm install
npm run build
npm start
```

#### Windows Executable
Download `pos_summary-win-x64-v4.exe` from the release package and run it.

### Usage

#### Basic Upload
```bash
curl -X POST "http://localhost:3000/excel/upload?tasks=summary&terminalIdColumn=terminal_id&grossAmountColumn=converted_gross_amount&vatColumn=vat&feesColumn=fees" \
  -F "file=@pos_export.xlsx" \
  -F "terminalMap=@terminal_map.xlsx" \
  -F "transferReport=@transfer_report.xlsx"
```

### Configuration

#### Query Parameters
- `transferIdColumn`: ID column name in transfer report (default: `id`)
- `mainIdColumn`: ID column name in main file (default: `id`)
- `terminalIdColumn`: Terminal ID column (default: `terminal_id`)
- `grossAmountColumn`: Gross amount column (default: `converted_gross_amount`)
- `vatColumn`: VAT column (default: `vat`)
- `feesColumn`: Fees column (default: `fees`)

### Breaking Changes
- None

### Migration Guide
No migration required from v3.0.0.

### Network Access
The server listens on all interfaces (0.0.0.0) by default. For WSL2 users, see `WSL2_PORT_FORWARDING.md` for network setup instructions.

### Files Changed
- TBD

### Known Issues
- None

### Support
For issues or questions, please refer to the README.md file.

