## pos_summary (NestJS)

### What this does
- Accepts an uploaded Excel file (`.xlsx`) or CSV (`.csv`) via HTTP
- Parses the first sheet into JSON rows
- Runs a small “task pipeline” (validate / transform / summarize)
- Returns a JSON response with row count, summary, and any errors

### Run locally

```bash
cd /home/aqeel/pos_summary
npm install
npm run start:dev
```

### Upload an Excel file

```bash
curl -sS -X POST "http://localhost:3000/excel/upload?tasks=validate,summary&required=terminal_id,converted_gross_amount,vat,fees&terminalIdColumn=terminal_id&grossAmountColumn=converted_gross_amount&vatColumn=vat&feesColumn=fees" \
  -F "file=@/path/to/your.xlsx" | jq
```

### Add terminal names (optional mapping file)
Upload a second file field called **`terminalMap`** (CSV or XLSX) with **2 columns**:

- column 1: `terminal_id`
- column 2: `terminal_name` (or any name text)

Example:

```bash
curl -sS -X POST "http://localhost:3000/excel/upload?tasks=summary&terminalIdColumn=terminal_id&grossAmountColumn=converted_gross_amount&vatColumn=vat&feesColumn=fees" \
  -F "file=@/path/to/pos.xlsx" \
  -F "terminalMap=@/path/to/terminal_map.csv" | jq '.summary.perTerminal'
```

### Download the summary as XLSX

```bash
curl -sS -X POST "http://localhost:3000/excel/download?tasks=summary&terminalIdColumn=terminal_id&grossAmountColumn=converted_gross_amount&vatColumn=vat&feesColumn=fees" \
  -F "file=@/path/to/pos.xlsx" \
  -F "terminalMap=@/path/to/terminal_map.csv" \
  -o pos_summary.xlsx
```

### Notes
- By default it uses the **first worksheet**.
- You can tweak required columns and “amount column” via query params (see controller).


