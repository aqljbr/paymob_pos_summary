# Changelog

## Version 4.0.0 (2024)

### New Features
- TBD

### Improvements
- TBD

### Bug Fixes
- TBD

---

## Version 3.0.0 (2024)

### New Features
- **Transfer Report Support**: Added support for a third Excel import file called "transferReport"
  - Transfer report contains net_amount, VAT, and fees
  - Automatically matches transactions to main file by ID field
  - Merges transfer report transactions with terminal_id from main file
  - Prevents double-counting by removing matched main file rows

- **XLSX Export**: Changed all exports from CSV to XLSX format
  - Summary downloads now generate proper Excel files
  - Better formatting and compatibility

- **Grouped Terminal Transactions View**: 
  - When terminals are grouped by name, clicking on grouped rows shows combined transactions table
  - Displays all transactions from multiple terminals in a single view
  - Full filtering and pagination support for grouped terminals

### Improvements
- Server now listens on all interfaces (0.0.0.0) by default for network access
- Improved transaction matching logic using ID-based matching instead of amount-based
- Better error handling for unmatched transfer report transactions
- Fixed calculation issues with double-counting of matched transactions

### Technical Changes
- Added query parameters: `transferIdColumn`, `mainIdColumn` for ID-based matching
- Removed redundant transfer report column parameters (uses same column names as main file)
- Updated UI to handle grouped terminal views
- Enhanced terminal detail view to support multiple terminal IDs

### Bug Fixes
- Fixed double-counting issue when transfer report transactions matched main file rows
- Corrected net amount calculations in summaries
- Fixed grouped terminal row click handling

---

## Version 0.1.0 (Initial Release)
- Basic Excel/CSV file upload and processing
- Terminal summarization
- Terminal mapping support
- CSV export functionality
- Web UI for file upload and terminal browsing
- Missing line detection algorithm




