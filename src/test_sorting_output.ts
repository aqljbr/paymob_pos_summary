import { ExcelService } from './excel/excel.service';
import { UploadExcelQueryDto } from './excel/dto/upload-excel-query.dto';

async function testSorting() {
    const service = new ExcelService();

    // Mock terminal map file content
    // Order: C, A, B (but B is not in map, so it should come last or sorted by gross amount)
    // Let's say map has C and A.
    const terminalMapContent = `terminal_id,name
C,Terminal C
A,Terminal A
`;
    const terminalMapBuffer = Buffer.from(terminalMapContent, 'utf-8');

    // Mock data file content
    // Terminals: A, B, C
    // Gross amounts: A=100, B=500, C=200
    // expected order if no map: B (500), C (200), A (100)
    // expected order with map (C, A): C (200), A (100), B (500) -> wait, B is not in map.
    // My logic:
    // 1. In map (by map index)
    // 2. Not in map (by gross amount desc)
    // So: C (index 0), A (index 1), B (not in map, gross 500)

    const csvContent = `terminal_id,converted_gross_amount,vat,fees
A,100,10,1
B,500,50,5
C,200,20,2
`;
    const fileBuffer = Buffer.from(csvContent, 'utf-8');

    const query: UploadExcelQueryDto = {
        tasks: ['summary'],
        terminalIdColumn: 'terminal_id',
        grossAmountColumn: 'converted_gross_amount',
        vatColumn: 'vat',
        feesColumn: 'fees',
    };

    console.log("--- Testing Sorting with Terminal Map ---");
    const result = await service.processExcel(
        { buffer: fileBuffer, originalname: 'data.csv', mimetype: 'text/csv' },
        query,
        { buffer: terminalMapBuffer, originalname: 'map.csv', mimetype: 'text/csv' }
    );

    const summary = result.summary?.perTerminal;
    if (!summary) {
        console.error("No summary generated!");
        return;
    }

    console.log("Terminal Order:");
    summary.forEach(t => {
        console.log(`${t.terminalId}: Gross ${t.grossAmount} (Map Name: ${t.terminalName})`);
    });

    // Verification
    const ids = summary.map(t => t.terminalId);
    const expected = ['C', 'A', 'B'];
    const passed = JSON.stringify(ids) === JSON.stringify(expected);

    if (passed) {
        console.log("\n✅ TEST PASSED: Order matches expected (C, A, B)");
    } else {
        console.error(`\n❌ TEST FAILED: Expected ${JSON.stringify(expected)}, got ${JSON.stringify(ids)}`);
    }
}

testSorting().catch(console.error);
