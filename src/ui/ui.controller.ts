import { Controller, Get, Header } from '@nestjs/common';

@Controller()
export class UiController {
  @Get('/')
  @Header('Content-Type', 'text/html; charset=utf-8')
  root() {
    // No-build UI: upload an .xlsx/.csv, browse terminals, and detect likely missing lines vs ERP total.
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>POS Summary</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #0b1220;
        --card: rgba(255,255,255,0.92);
        --card-border: rgba(255,255,255,0.18);
        --text: #0f172a;
        --muted: #475569;
        --muted2: #64748b;
        --line: rgba(148,163,184,0.35);
        --shadow: 0 18px 50px rgba(2, 6, 23, 0.30);
        --shadow2: 0 1px 2px rgba(2, 6, 23, 0.12);
        --brand: #111827;
        --good: #16a34a;
        --bad: #dc2626;
        --warn: #f59e0b;
        --chip: rgba(15, 23, 42, 0.06);
        --chip2: rgba(2, 6, 23, 0.06);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, "Apple Color Emoji", "Segoe UI Emoji";
        color: var(--text);
        background:
          radial-gradient(1200px 600px at 20% 10%, rgba(56, 189, 248, 0.25), transparent 60%),
          radial-gradient(900px 500px at 85% 20%, rgba(99, 102, 241, 0.25), transparent 55%),
          radial-gradient(900px 500px at 30% 90%, rgba(34, 197, 94, 0.18), transparent 55%),
          var(--bg);
        min-height: 100vh;
      }
      a { color: inherit; text-decoration: none; }
      .wrap { max-width: 1120px; margin: 0 auto; padding: 22px 16px 48px; }
      .topbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
      .brand { display: flex; align-items: center; gap: 10px; color: rgba(255,255,255,0.92); }
      .logo { width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, rgba(56,189,248,1), rgba(99,102,241,1)); box-shadow: 0 10px 25px rgba(56,189,248,0.15); }
      .brand h1 { font-size: 16px; margin: 0; letter-spacing: 0.2px; }
      .brand .sub { font-size: 12px; color: rgba(255,255,255,0.70); margin-top: 1px; }
      .card {
        background: var(--card);
        border: 1px solid var(--card-border);
        border-radius: 16px;
        box-shadow: var(--shadow);
        overflow: hidden;
      }
      .cardHeader {
        padding: 14px 16px;
        border-bottom: 1px solid rgba(2,6,23,0.08);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        background: rgba(255,255,255,0.65);
        backdrop-filter: blur(10px);
        position: sticky;
        top: 0;
        z-index: 20;
      }
      .title { font-size: 14px; font-weight: 800; letter-spacing: 0.2px; }
      .chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; border: 1px solid rgba(2,6,23,0.10); background: var(--chip); font-size: 12px; color: rgba(15,23,42,0.75); }
      .chip.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
      .content { padding: 16px; }
      .grid { display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 14px; }
      @media (max-width: 980px) { .grid { grid-template-columns: 1fr; } }
      .panel { border: 1px solid rgba(2,6,23,0.08); border-radius: 14px; background: rgba(255,255,255,0.75); box-shadow: var(--shadow2); }
      .panelHead { padding: 12px 12px 10px; border-bottom: 1px solid rgba(2,6,23,0.06); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .panelTitle { font-weight: 800; font-size: 13px; }
      .panelBody { padding: 12px; }
      .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
      label { font-size: 12px; font-weight: 700; color: rgba(15,23,42,0.75); display: block; margin-bottom: 6px; }
      input[type="file"] { font-size: 13px; }
      input[type="text"], input[type="number"] {
        padding: 10px 10px;
        border: 1px solid rgba(15,23,42,0.15);
        border-radius: 12px;
        min-width: 260px;
        background: rgba(255,255,255,0.92);
        outline: none;
        font-size: 13px;
      }
      input[type="text"]:focus, input[type="number"]:focus { border-color: rgba(99,102,241,0.55); box-shadow: 0 0 0 4px rgba(99,102,241,0.12); }
      .btn {
        padding: 10px 12px;
        border: 1px solid rgba(2,6,23,0.18);
        background: rgba(17,24,39,1);
        color: #fff;
        border-radius: 12px;
        cursor: pointer;
        font-weight: 800;
        font-size: 13px;
      }
      .btn.secondary { background: rgba(255,255,255,0.85); color: rgba(15,23,42,0.88); }
      .btn.ghost { background: transparent; color: rgba(15,23,42,0.88); }
      .btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .hint { font-size: 12px; color: var(--muted2); margin-top: 10px; line-height: 1.4; }
      .status { margin-top: 10px; font-size: 13px; color: rgba(15,23,42,0.82); }
      .error { color: #b91c1c; white-space: pre-wrap; }
      .ok { color: var(--good); }
      .warn { color: #a16207; }
      .kv { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px; }
      .k { font-size: 12px; color: rgba(15,23,42,0.60); }
      .v { font-size: 14px; font-weight: 900; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
      .tableWrap { width: 100%; overflow: auto; border-radius: 12px; border: 1px solid rgba(2,6,23,0.08); background: rgba(255,255,255,0.92); }
      .tableWrap.tight { max-height: 62vh; }
      table { width: 100%; border-collapse: separate; border-spacing: 0; background: transparent; }
      th, td { border-bottom: 1px solid rgba(2,6,23,0.06); text-align: left; padding: 10px 10px; font-size: 13px; }
      th { color: rgba(15,23,42,0.75); font-weight: 900; background: #f8fafc; position: sticky; top: 0; z-index: 10; box-shadow: 0 1px 0 rgba(2,6,23,0.08); }
      tr:last-child td { border-bottom: none; }
      .tRight { text-align: right; }
      .small { font-size: 12px; color: rgba(15,23,42,0.62); }
      .pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--chip2); border: 1px solid rgba(2,6,23,0.10); font-size: 12px; color: rgba(15,23,42,0.78); }
      .rowGreen td { background: rgba(22,163,74,0.08); }
      .rowRed td { background: rgba(220,38,38,0.09); }
      .muted { color: rgba(15,23,42,0.62); }
      .clickable { cursor: pointer; }
      .footerNote { color: rgba(255,255,255,0.70); font-size: 12px; margin-top: 12px; text-align: center; }
      .split { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="topbar">
        <div class="brand">
          <div class="logo"></div>
          <div>
            <h1>POS Summary</h1>
            <div class="sub">Upload → browse terminals → detect likely missing lines vs ERP total</div>
          </div>
        </div>
        <div class="split">
          <a class="chip mono" href="/health" target="_blank" rel="noreferrer">/health</a>
          <span id="buildChip" class="chip mono">ready</span>
        </div>
      </div>

      <div class="card">
        <div class="cardHeader">
          <div class="title" id="viewTitle">Upload</div>
          <div class="split">
            <button id="backBtn" class="btn secondary" style="display:none">← Back</button>
            <button id="downloadBtn" class="btn secondary" disabled>Download summary XLSX</button>
          </div>
        </div>

        <div class="content">
          <div class="grid">
            <div class="panel">
              <div class="panelHead">
                <div class="panelTitle">Upload</div>
                <span class="pill mono" id="sheetInfo">sheet: —</span>
              </div>
              <div class="panelBody">
                <div class="row">
                  <div>
                    <label>POS export (.xlsx or .csv)</label>
                    <input id="file" type="file" accept=".xlsx,.csv,text/csv,application/csv" />
                  </div>
                  <div>
                    <label>Terminal map (optional: terminal_id, terminal_name)</label>
                    <input id="terminalMap" type="file" accept=".xlsx,.csv,text/csv,application/csv" />
                  </div>
                  <div>
                    <label>Transfer report (optional)</label>
                    <input id="transferReport" type="file" accept=".xlsx,.csv,text/csv,application/csv" />
                  </div>
                  <div>
                    <label>Columns (terminal_id, gross, vat, fees)</label>
                    <input id="cols" type="text" value="terminal_id,converted_gross_amount,vat,fees" />
                    <div class="hint">
                      Headers are normalized (spaces/dashes → <span class="mono">_</span>, lowercase). Example: “Converted Gross Amount” → <span class="mono">converted_gross_amount</span>.
                    </div>
                  </div>
                  <div>
                    <button id="uploadBtn" class="btn">Upload & summarize</button>
                  </div>
                </div>
                <div id="status" class="status"></div>
                <div id="errors" class="status error"></div>
              </div>
            </div>

            <div class="panel">
              <div class="panelHead">
                <div class="panelTitle">How detection works</div>
              </div>
              <div class="panelBody">
                <div class="hint">
                  On a terminal page you’ll enter the <b>ERP gross total</b> for that terminal.
                  If POS gross ≠ ERP gross, the app searches for a small set of POS lines whose gross adds up to the difference and highlights them in red.
                </div>
                <div class="hint">
                  Tip: keep the scope tight (one terminal, same period) and assume missing lines are usually 1–3 transactions.
                </div>
              </div>
            </div>
          </div>

          <div id="view"></div>
        </div>
      </div>

      <div class="footerNote">No data is stored server-side. Files are processed in-memory per request.</div>
    </div>

    <script>
      const $ = (id) => document.getElementById(id);
      const fileEl = $("file");
      const terminalMapEl = $("terminalMap");
      const transferReportEl = $("transferReport");
      const colsEl = $("cols");
      const uploadBtn = $("uploadBtn");
      const downloadBtn = $("downloadBtn");
      const backBtn = $("backBtn");
      const statusEl = $("status");
      const errorsEl = $("errors");
      const viewEl = $("view");
      const viewTitleEl = $("viewTitle");
      const sheetInfoEl = $("sheetInfo");
      const buildChipEl = $("buildChip");

      let lastResult = null; // /excel/upload JSON result
      let lastConfig = null; // derived from cols
      let lastTerminalId = null;
      let groupingMode = "id"; // "id" or "name"

      function fmt(n) {
        if (n === undefined || n === null || Number.isNaN(Number(n))) return "";
        const x = Number(n);
        return x.toLocaleString(undefined, { maximumFractionDigits: 4 });
      }

      function pct(n) {
        if (n === undefined || n === null || Number.isNaN(Number(n))) return "";
        return Number(n).toFixed(4) + "%";
      }

      function setBusy(busy) {
        uploadBtn.disabled = busy;
        uploadBtn.textContent = busy ? "Uploading..." : "Upload & summarize";
        downloadBtn.disabled = busy || !lastResult;
        backBtn.disabled = busy;
        buildChipEl.textContent = busy ? "working..." : "ready";
      }

      function parseCols() {
        const cols = (colsEl.value || "").split(",").map((s) => s.trim()).filter(Boolean);
        const [terminalIdColumn, grossAmountColumn, vatColumn, feesColumn] = cols;
        return { terminalIdColumn, grossAmountColumn, vatColumn, feesColumn };
      }

      function toNumber(value) {
        if (value === null || value === undefined || value === "") return 0;
        if (typeof value === "number") return Number.isFinite(value) ? value : 0;
        const s = String(value).trim().replace(/,/g, "");
        const n = Number(s);
        return Number.isFinite(n) ? n : 0;
      }

      function toCents(value) {
        return Math.round(toNumber(value) * 100);
      }

      function centsToStr(cents) {
        const n = (Number(cents) || 0) / 100;
        return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }

      function sumCents(rows, col) {
        let s = 0;
        for (const r of rows) s += toCents(r[col]);
        return s;
      }

      function downloadText(filename, text, mime = "text/plain;charset=utf-8") {
        const blob = new Blob([text], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      // Returns a Set of row indexes (within rows[]) that are "missing" candidates.
      function detectMissingLines(rows, grossCol, deltaCents, opts = {}) {
        const maxK = opts.maxK ?? 3;              // try up to 3 lines
        const tol = opts.toleranceCents ?? 1;     // 1 cent tolerance
        const maxCandidates = opts.maxCandidates ?? 650;

        if (deltaCents <= tol) return new Set();

        let cand = rows
          .map((r, idx) => ({ idx, amt: toCents(r[grossCol]) }))
          .filter(x => x.amt > 0 && x.amt <= deltaCents + tol);

        cand.sort((a, b) => b.amt - a.amt);
        if (cand.length > maxCandidates) cand = cand.slice(0, maxCandidates);

        // 1-sum
        for (const x of cand) {
          if (Math.abs(x.amt - deltaCents) <= tol) return new Set([x.idx]);
        }

        if (maxK >= 2) {
          // 2-sum with map: amount -> one index (good enough for detection)
          const seen = new Map();
          for (const x of cand) seen.set(x.amt, x.idx);
          for (const x of cand) {
            const need = deltaCents - x.amt;
            for (let d = -tol; d <= tol; d++) {
              const j = seen.get(need + d);
              if (j !== undefined && j !== x.idx) return new Set([x.idx, j]);
            }
          }
        }

        if (maxK >= 3) {
          // 3-sum: fix one, then 2-sum on rest (bounded)
          const map = new Map();
          for (const x of cand) {
            const arr = map.get(x.amt) ?? [];
            arr.push(x.idx);
            map.set(x.amt, arr);
          }
          for (let a = 0; a < cand.length; a++) {
            const xa = cand[a];
            const target2 = deltaCents - xa.amt;
            if (target2 <= 0) continue;
            for (let b = a + 1; b < cand.length; b++) {
              const xb = cand[b];
              const need = target2 - xb.amt;
              for (let d = -tol; d <= tol; d++) {
                const arr = map.get(need + d);
                if (!arr) continue;
                const xcIdx = arr.find(i => i !== xa.idx && i !== xb.idx);
                if (xcIdx !== undefined) return new Set([xa.idx, xb.idx, xcIdx]);
              }
            }
          }
        }

        return new Set();
      }

      function setHashTerminal(terminalId) {
        if (!terminalId) {
          location.hash = "";
        } else {
          location.hash = "terminal=" + encodeURIComponent(String(terminalId));
        }
      }

      function getHashTerminal() {
        const h = (location.hash || "").replace(/^#/, "");
        const parts = new URLSearchParams(h);
        return parts.get("terminal");
      }

      function renderTerminalList() {
        const perTerminal = lastResult?.summary?.perTerminal || [];
        const voidedCount = lastResult?.voidedRows?.length || 0;
        viewTitleEl.textContent = "Terminals";
        backBtn.style.display = "none";

        if (!Array.isArray(perTerminal) || perTerminal.length === 0) {
          viewEl.innerHTML = \`<div class="status warn">No terminals found in the summary. Check your column mapping.</div>\`;
          return;
        }

        const renderRows = (q) => {
          const rawList = lastResult?.summary?.perTerminal || [];
          let displayList = rawList;

          if (groupingMode === "name") {
            // Aggregate by terminal name
            // Note: If backend already grouped by name, terminalId may be comma-separated
            const map = new Map();
            for (const t of rawList) {
              const name = (t.terminalName || "").trim();
              const key = name || t.terminalId; // fallback if no name
              const agg = map.get(key) || {
                terminalIds: new Set(),
                terminalName: key,
                grossAmount: 0,
                vat: 0,
                fees: 0,
                netAmount: 0
              };
              // Handle comma-separated terminal IDs from backend (when backend groups by name)
              const terminalIdStr = String(t.terminalId || "").trim();
              if (terminalIdStr.includes(",")) {
                // Split comma-separated IDs and add each individually
                terminalIdStr.split(",").forEach(id => {
                  const trimmedId = id.trim();
                  if (trimmedId) agg.terminalIds.add(trimmedId);
                });
              } else {
                // Single terminal ID
                if (terminalIdStr) agg.terminalIds.add(terminalIdStr);
              }
              agg.grossAmount += Number(t.grossAmount || 0);
              agg.vat += Number(t.vat || 0);
              agg.fees += Number(t.fees || 0);
              agg.netAmount += Number(t.netAmount || 0);
              map.set(key, agg);
            }
            displayList = Array.from(map.values()).map(a => {
              const feesPercentOfGross = a.grossAmount !== 0 ? (a.fees / a.grossAmount) * 100 : 0;
              return {
                terminalId: Array.from(a.terminalIds).sort().join(", "), // Display all IDs
                terminalName: a.terminalName,
                grossAmount: a.grossAmount,
                vat: a.vat,
                fees: a.fees,
                netAmount: a.netAmount,
                feesPercentOfGross
              };
            });
            // Sort by gross desc - REMOVED to respect mapping file order from backend
            // displayList.sort((a,b) => b.grossAmount - a.grossAmount);
          }

          const qq = String(q || "").toLowerCase().trim();
          const filtered = qq
            ? displayList.filter((t) => {
                const id = String(t?.terminalId ?? "");
                const name = String(t?.terminalName ?? "");
                return (id + " " + name).toLowerCase().includes(qq);
              })
            : displayList;

          return filtered
            .map((t) => {
              const id = t.terminalId ?? "";
              const name = t.terminalName ?? "";
              // When grouping by name, all rows should show transactions for that terminal name
              const isGroup = groupingMode === "name";
              // Make grouped rows clickable to show combined transactions
              // Store both terminal IDs and name for proper filtering
              const clickAttr = \`class="clickable" data-terminal="\${String(id).replace(/"/g, "&quot;")}" data-terminal-name="\${String(name).replace(/"/g, "&quot;")}" data-is-group="\${isGroup ? "true" : "false"}"\`;
              const idDisplay = (isGroup && id.includes(",")) ? \`<span title="\${id}">\${id.length > 20 ? id.slice(0, 20) + "..." : id}</span>\` : id;

              return \`<tr \${clickAttr}>
                <td class="mono">\${idDisplay}</td>
                <td>\${name}</td>
                <td class="tRight">\${fmt(t.grossAmount)}</td>
                <td class="tRight">\${fmt(t.vat)}</td>
                <td class="tRight">\${fmt(t.fees)}</td>
                <td class="tRight"><b>\${fmt(t.netAmount)}</b></td>
                <td class="tRight">\${pct(t.feesPercentOfGross)}</td>
              </tr>\`;
            })
            .join("");
        };

        viewEl.innerHTML = \`
          <div class="panel" style="margin-top: 14px;">
            <div class="panelHead">
              <div class="panelTitle">Terminal summary</div>
              <span class="pill mono">\${perTerminal.length} terminals</span>
            </div>
            <div class="panelBody">
              <div class="hint">Click a terminal to view its transaction lines and run missing-line detection vs an ERP total.</div>
              \${voidedCount > 0 ? \`<div class="hint" style="margin-top: 8px; color: var(--warn);">Note: \${voidedCount} voided transaction(s) excluded from calculations. View them in terminal details.</div>\` : ""}
              <div class="row" style="margin-top: 12px;">
                <div class="split">
                  <div>
                    <label>Search terminals</label>
                    <input id="terminalFilter" type="text" placeholder="type to filter (terminal id / name)" style="min-width: 320px;" />
                  </div>
                  <div>
                    <label>Group by</label>
                    <div class="split" style="gap: 0; border: 1px solid rgba(2,6,23,0.18); border-radius: 12px; overflow: hidden;">
                      <button id="groupById" class="btn ghost" style="border-radius:0; border:none; background: \${groupingMode==='id'?'var(--chip)':'transparent'}; font-weight:\${groupingMode==='id'?'900':'400'}">Terminal ID</button>
                      <div style="width:1px; background:rgba(2,6,23,0.1); align-self:stretch"></div>
                      <button id="groupByName" class="btn ghost" style="border-radius:0; border:none; background: \${groupingMode==='name'?'var(--chip)':'transparent'}; font-weight:\${groupingMode==='name'?'900':'400'}">Terminal Name</button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="tableWrap tight" style="margin-top: 10px;">
                <table>
                  <thead>
                    <tr>
                      <th>terminal_id</th>
                      <th>name</th>
                      <th class="tRight">gross</th>
                      <th class="tRight">vat</th>
                      <th class="tRight">fees</th>
                      <th class="tRight">net</th>
                      <th class="tRight">fees%</th>
                    </tr>
                  </thead>
                  <tbody id="terminalTbody">\${renderRows("")}</tbody>
                </table>
              </div>
            </div>
          </div>\`;

        const tbody = viewEl.querySelector("#terminalTbody");
        const filter = viewEl.querySelector("#terminalFilter");
        const groupByIdBtn = viewEl.querySelector("#groupById");
        const groupByNameBtn = viewEl.querySelector("#groupByName");

        const wireRowClicks = () => {
          viewEl.querySelectorAll("tr[data-terminal]").forEach((tr) => {
            tr.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              const tid = tr.getAttribute("data-terminal");
              const isGroup = tr.getAttribute("data-is-group") === "true";
              if (!tid) {
                console.warn("No terminal ID found in clicked row");
                return;
              }
              if (isGroup) {
                // For grouped terminals (when grouping by name), show combined transactions directly
                renderGroupedTerminalDetail(tid);
              } else {
                // When grouping by ID, use hash navigation
                setHashTerminal(tid);
              }
            });
          });
        };

        const refresh = () => {
          const q = filter?.value || "";
          if (tbody) tbody.innerHTML = renderRows(q);
          wireRowClicks();
        };

        // Live filtering: input + keyup fallback.
        if (filter) {
          filter.addEventListener("input", refresh);
          filter.addEventListener("keyup", refresh);
        }

        if (groupByIdBtn && groupByNameBtn) {
          groupByIdBtn.onclick = () => { groupingMode = "id"; renderTerminalList(); };
          groupByNameBtn.onclick = () => { groupingMode = "name"; renderTerminalList(); };
        }
        wireRowClicks();
      }

      function renderGroupedTerminalDetail(terminalIds) {
        // terminalIds is a comma-separated string like "ID1, ID2, ID3" or a single ID
        // Split by comma and filter out empty strings
        const ids = String(terminalIds || "").split(",").map(id => id.trim()).filter(Boolean);
        if (ids.length === 0) {
          console.warn("No terminal IDs found in:", terminalIds);
          return;
        }
        renderTerminalDetail(terminalIds, ids);
      }

      function renderTerminalDetail(terminalId, terminalIdArray = null) {
        const cfg = lastConfig;
        const rowsAll = lastResult?.rows || [];
        const voidedRowsAll = lastResult?.voidedRows || [];
        const terminalIdColumn = cfg?.terminalIdColumn;
        const grossCol = cfg?.grossAmountColumn;
        const vatCol = cfg?.vatColumn;
        const feesCol = cfg?.feesColumn;
        if (!terminalIdColumn || !grossCol || !vatCol || !feesCol) {
          viewEl.innerHTML = \`<div class="status error">Missing column configuration. Please re-upload and ensure the 4 columns are set.</div>\`;
          return;
        }

        // If terminalIdArray is provided, filter by multiple IDs (for grouped terminals)
        // Otherwise, filter by single ID
        // Normalize terminal IDs for comparison (trim and handle case)
        const normalizeTerminalId = (id) => String(id ?? "").trim();
        const normalizedTerminalIdArray = terminalIdArray 
          ? terminalIdArray.map(normalizeTerminalId)
          : null;
        const normalizedTerminalId = normalizeTerminalId(terminalId);
        
        const termRows = terminalIdArray
          ? rowsAll.filter((r) => {
              const rowTerminalId = normalizeTerminalId(r?.[terminalIdColumn]);
              return normalizedTerminalIdArray.includes(rowTerminalId);
            })
          : rowsAll.filter((r) => normalizeTerminalId(r?.[terminalIdColumn]) === normalizedTerminalId);
        
        // Filter voided rows for this terminal
        const termVoidedRows = terminalIdArray
          ? voidedRowsAll.filter((r) => {
              const rowTerminalId = normalizeTerminalId(r?.[terminalIdColumn]);
              return normalizedTerminalIdArray.includes(rowTerminalId);
            })
          : voidedRowsAll.filter((r) => normalizeTerminalId(r?.[terminalIdColumn]) === normalizedTerminalId);
        const posGross = sumCents(termRows, grossCol);
        const posVat = sumCents(termRows, vatCol);
        const posFees = sumCents(termRows, feesCol);
        const posNet = posGross - posVat - posFees;

        const isGrouped = terminalIdArray && terminalIdArray.length > 1;
        viewTitleEl.textContent = isGrouped ? \`Terminals: \${terminalIdArray.join(", ")}\` : "Terminal " + terminalId;
        backBtn.style.display = "";
        backBtn.onclick = () => setHashTerminal("");

        const perTerminal = lastResult?.summary?.perTerminal || [];
        // For grouped terminals, find the first matching terminal info or use the grouped name
        const tInfo = isGrouped 
          ? perTerminal.find((t) => terminalIdArray.includes(String(t.terminalId)))
          : perTerminal.find((t) => String(t.terminalId) === String(terminalId));
        const termName = isGrouped 
          ? (perTerminal.find((t) => terminalIdArray.includes(String(t.terminalId)))?.terminalName ?? terminalIdArray.join(", "))
          : (tInfo?.terminalName ?? "");

        // Pagination + filter
        const pageSize = 200;
        let page = 1;
        let filterText = "";
        let maxK = 3;
        let toleranceCents = 1;
        let maxCandidates = 650;
        let missingSet = new Set();
        let delta = 0;

        function computeMissing(erpGrossCents) {
          delta = posGross - erpGrossCents;
          missingSet = detectMissingLines(termRows, grossCol, delta, { maxK, toleranceCents, maxCandidates });
        }

        function rowClass(idx, erpGrossCents) {
          const d = posGross - erpGrossCents;
          if (Math.abs(d) <= toleranceCents) return "rowGreen";
          return missingSet.has(idx) ? "rowRed" : "";
        }

        function renderTxTable(erpGrossCents) {
          const q = (filterText || "").toLowerCase();
          const filtered = q
            ? termRows
                .map((r, idx) => ({ r, idx }))
                .filter(({ r }) => JSON.stringify(r).toLowerCase().includes(q))
            : termRows.map((r, idx) => ({ r, idx }));

          const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
          page = Math.min(page, totalPages);
          const start = (page - 1) * pageSize;
          const slice = filtered.slice(start, start + pageSize);

          const body = slice.map(({ r, idx }) => {
            // Get transaction ID (try common variations)
            const transactionId = String(r?.id ?? r?.transaction_id ?? r?.transactionId ?? r?.trx_id ?? r?.trxId ?? "");
            // Get date (try common variations)
            const date = String(r?.paid_at ?? r?.paidAt ?? r?.paidat ?? r?.date ?? r?.created_at ?? r?.createdAt ?? "");
            const excelRow = r?.__rowNumber ?? "";
            const gross = fmt(toNumber(r[grossCol]));
            const vat = fmt(toNumber(r[vatCol]));
            const fees = fmt(toNumber(r[feesCol]));
            const net = fmt(toNumber(r[grossCol]) - toNumber(r[vatCol]) - toNumber(r[feesCol]));
            const terminalId = String(r?.[terminalIdColumn] ?? "");
            
            return \`<tr class="\${rowClass(idx, erpGrossCents)}">
              <td class="mono small">\${excelRow || ""}</td>
              <td class="mono">\${transactionId || "—"}</td>
              <td>\${date || "—"}</td>
              <td class="mono">\${terminalId}</td>
              <td class="tRight mono">\${gross}</td>
              <td class="tRight mono">\${vat}</td>
              <td class="tRight mono">\${fees}</td>
              <td class="tRight mono"><b>\${net}</b></td>
            </tr>\`;
          }).join("");

          return \`
            <div class="split" style="justify-content: space-between; margin-top: 10px;">
              <div class="small">Showing \${start + 1}-\${Math.min(start + slice.length, filtered.length)} of \${filtered.length} rows</div>
              <div class="split">
                <button class="btn secondary" id="prevPage" \${page <= 1 ? "disabled" : ""}>Prev</button>
                <span class="pill mono">page \${page}/\${totalPages}</span>
                <button class="btn secondary" id="nextPage" \${page >= totalPages ? "disabled" : ""}>Next</button>
              </div>
            </div>
            <div class="tableWrap" style="margin-top: 10px;">
              <table>
                <thead>
                  <tr>
                    <th class="mono small">Row</th>
                    <th class="mono">ID</th>
                    <th>Date</th>
                    <th class="mono">Terminal ID</th>
                    <th class="tRight">Gross</th>
                    <th class="tRight">VAT</th>
                    <th class="tRight">Fees</th>
                    <th class="tRight">Net</th>
                  </tr>
                </thead>
                <tbody>\${body}</tbody>
              </table>
            </div>\`;
        }

        function render(erpGrossCents) {
          computeMissing(erpGrossCents);

          const d = posGross - erpGrossCents;
          const deltaAbs = Math.abs(d);
          const match = deltaAbs <= toleranceCents;
          const statusChip = match
            ? \`<span class="chip mono ok">match ✓</span>\`
            : \`<span class="chip mono warn">delta: \${centsToStr(d)} </span>\`;

          const detectedCount = missingSet.size;
          const detectedChip = match
            ? \`<span class="chip mono">all lines green</span>\`
            : detectedCount
              ? \`<span class="chip mono">highlighted: \${detectedCount} line(s)</span>\`
              : \`<span class="chip mono warn">no exact set found (try max lines / tolerance)</span>\`;

          viewEl.innerHTML = \`
            <div class="panel" style="margin-top: 14px;">
              <div class="panelHead">
                <div class="panelTitle">Terminal details</div>
                <div class="split">
                  <span class="pill mono">\${termName ? termName : "—"}</span>
                  \${statusChip}
                  \${detectedChip}
                </div>
              </div>
              <div class="panelBody">
                <div class="kv">
                  <div><div class="k">POS gross (computed)</div><div class="v mono">\${centsToStr(posGross)}</div></div>
                  <div><div class="k">ERP gross (enter)</div>
                    <div class="v">
                      <input id="erpGross" type="text" inputmode="decimal" placeholder="e.g. 1234.56" style="min-width: 220px;" />
                    </div>
                  </div>
                  <div><div class="k">POS vat</div><div class="v mono">\${centsToStr(posVat)}</div></div>
                  <div><div class="k">POS fees</div><div class="v mono">\${centsToStr(posFees)}</div></div>
                  <div><div class="k">POS net (gross - vat - fees)</div><div class="v mono">\${centsToStr(posNet)}</div></div>
                  <div><div class="k">Rows</div><div class="v mono">\${termRows.length}</div></div>
                </div>

                <div class="row" style="margin-top: 12px;">
                  <div>
                    <label>Search rows</label>
                    <input id="filter" type="text" placeholder="type to filter (matches any field)" style="min-width: 320px;" />
                  </div>
                  <div>
                    <label>Max missing lines</label>
                    <input id="maxK" type="number" min="1" max="3" value="\${maxK}" style="min-width: 130px;" />
                  </div>
                  <div>
                    <label>Tolerance (cents)</label>
                    <input id="tol" type="number" min="0" max="50" value="\${toleranceCents}" style="min-width: 150px;" />
                  </div>
                  <div>
                    <label>Search bound (rows)</label>
                    <input id="maxCand" type="number" min="50" max="5000" value="\${maxCandidates}" style="min-width: 170px;" />
                  </div>
                  <div style="align-self:end">
                    <button class="btn secondary" id="exportMissing" \${missingSet.size ? "" : "disabled"}>Export highlighted CSV</button>
                  </div>
                </div>

                <div class="hint" style="margin-top: 10px;">
                  Coloring: green = totals match, red = candidate “missing in ERP” lines (sum to delta). If no exact match is found, increase max lines/tolerance or narrow the time period.
                </div>

                <div id="txTable"></div>
                
                \${termVoidedRows.length > 0 ? \`
                  <div style="margin-top: 24px; padding-top: 20px; border-top: 2px solid rgba(2,6,23,0.15);">
                    <div class="panelHead" style="border: none; padding: 0 0 12px 0;">
                      <div class="panelTitle">Voided Transactions (excluded from calculations)</div>
                      <span class="pill mono">\${termVoidedRows.length} voided</span>
                    </div>
                    <div class="tableWrap" style="margin-top: 10px;">
                      <table>
                        <thead>
                          <tr>
                            <th class="mono small">Row</th>
                            <th class="mono">ID</th>
                            <th>Date</th>
                            <th class="mono">Terminal ID</th>
                            <th class="tRight">Gross</th>
                            <th class="tRight">VAT</th>
                            <th class="tRight">Fees</th>
                            <th class="tRight">Net</th>
                          </tr>
                        </thead>
                        <tbody>
                          \${termVoidedRows.map((r) => {
                            const transactionId = String(r?.id ?? r?.transaction_id ?? r?.transactionId ?? r?.trx_id ?? r?.trxId ?? "");
                            const date = String(r?.paid_at ?? r?.paidAt ?? r?.paidat ?? r?.date ?? r?.created_at ?? r?.createdAt ?? "");
                            const excelRow = r?.__rowNumber ?? "";
                            const gross = fmt(toNumber(r[grossCol]));
                            const vat = fmt(toNumber(r[vatCol]));
                            const fees = fmt(toNumber(r[feesCol]));
                            const net = fmt(toNumber(r[grossCol]) - toNumber(r[vatCol]) - toNumber(r[feesCol]));
                            const terminalId = String(r?.[terminalIdColumn] ?? "");
                            return \`
                            <tr>
                              <td class="mono small muted">\${excelRow || ""}</td>
                              <td class="mono muted">\${transactionId || "—"}</td>
                              <td class="muted">\${date || "—"}</td>
                              <td class="mono muted">\${terminalId}</td>
                              <td class="tRight mono muted">\${gross}</td>
                              <td class="tRight mono muted">\${vat}</td>
                              <td class="tRight mono muted">\${fees}</td>
                              <td class="tRight mono muted">\${net}</td>
                            </tr>
                          \`;
                          }).join("")}
                        </tbody>
                      </table>
                    </div>
                  </div>
                \` : ""}
              </div>
            </div>\`;

          const erpInput = viewEl.querySelector("#erpGross");
          const filterInput = viewEl.querySelector("#filter");
          const maxKInput = viewEl.querySelector("#maxK");
          const tolInput = viewEl.querySelector("#tol");
          const maxCandInput = viewEl.querySelector("#maxCand");
          const exportBtn = viewEl.querySelector("#exportMissing");
          const txTableEl = viewEl.querySelector("#txTable");

          // Default ERP to computed POS gross for convenience.
          erpInput.value = centsToStr(posGross);

          const refresh = () => {
            const erpCents = toCents(erpInput.value);
            maxK = Math.max(1, Math.min(3, Number(maxKInput.value) || 3));
            toleranceCents = Math.max(0, Math.min(50, Number(tolInput.value) || 0));
            maxCandidates = Math.max(50, Math.min(5000, Number(maxCandInput.value) || 650));
            filterText = filterInput.value || "";
            computeMissing(erpCents);
            exportBtn.disabled = missingSet.size === 0;

            txTableEl.innerHTML = renderTxTable(erpCents);
            const prev = viewEl.querySelector("#prevPage");
            const next = viewEl.querySelector("#nextPage");
            if (prev) prev.onclick = () => { page = Math.max(1, page - 1); refresh(); };
            if (next) next.onclick = () => { page = page + 1; refresh(); };
          };

          erpInput.addEventListener("input", () => { page = 1; refresh(); });
          filterInput.addEventListener("input", () => { page = 1; refresh(); });
          maxKInput.addEventListener("change", () => { page = 1; refresh(); });
          tolInput.addEventListener("change", () => { page = 1; refresh(); });
          maxCandInput.addEventListener("change", () => { page = 1; refresh(); });

          exportBtn.addEventListener("click", () => {
            const erpCents = toCents(erpInput.value);
            const d = posGross - erpCents;
            if (!missingSet.size) return;
            const lines = [];
            lines.push(["excel_row", "paid_at", "terminal_id", "gross", "vat", "fees", "net"].join(","));
            for (const idx of Array.from(missingSet.values())) {
              const r = termRows[idx];
              const excelRow = r?.__rowNumber ?? "";
              const paidAt = r?.paid_at ?? r?.paidAt ?? r?.paidat ?? "";
              const gross = toNumber(r[grossCol]);
              const vat = toNumber(r[vatCol]);
              const fees = toNumber(r[feesCol]);
              const net = gross - vat - fees;
              const vals = [excelRow, String(paidAt ?? ""), String(r?.[terminalIdColumn] ?? ""), gross, vat, fees, net];
              const esc = (v) => {
                const s = v === null || v === undefined ? "" : String(v);
                // NOTE: this HTML is served from a TS template string, so we must escape backslashes
                // to avoid injecting literal CR/LF into the regex at runtime.
                return /[",\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
              };
              lines.push(vals.map(esc).join(","));
            }
            lines.push("");
            // Avoid \d/\-/\. inside a TS template string (they get de-escaped and can break the regex).
            const fn = "missing_lines_terminal_" + String(terminalId) + "_delta_" + centsToStr(d).replace(/[^0-9.-]+/g, "_") + ".csv";
            // Same template-string escaping issue: keep the JS string as "\\r\\n", not literal CR/LF.
            downloadText(fn, "\uFEFF" + lines.join("\\r\\n"), "text/csv;charset=utf-8");
          });

          refresh();
        }

        render(posGross);
      }

      function renderFromHash() {
        if (!lastResult) {
          viewEl.innerHTML = "";
          return;
        }
        const tid = getHashTerminal();
        lastTerminalId = tid || null;
        if (tid) {
          renderTerminalDetail(tid);
        } else {
          renderTerminalList();
        }
      }

      uploadBtn.addEventListener("click", async () => {
        errorsEl.textContent = "";
        viewEl.innerHTML = "";
        statusEl.textContent = "";

        const file = fileEl.files && fileEl.files[0];
        if (!file) {
          errorsEl.textContent = "Please choose an .xlsx file.";
          return;
        }

        const cfg = parseCols();
        const { terminalIdColumn, grossAmountColumn, vatColumn, feesColumn } = cfg;
        if (!terminalIdColumn || !grossAmountColumn || !vatColumn || !feesColumn) {
          errorsEl.textContent = "Columns must include 4 comma-separated values: terminal_id, gross, vat, fees";
          return;
        }

        const qs = new URLSearchParams({
          tasks: "summary",
          terminalIdColumn,
          grossAmountColumn,
          vatColumn,
          feesColumn,
          required: [terminalIdColumn, grossAmountColumn, vatColumn, feesColumn].join(","),
        });

        const form = new FormData();
        form.append("file", file);
        const mapFile = terminalMapEl.files && terminalMapEl.files[0];
        if (mapFile) form.append("terminalMap", mapFile);
        const transferReportFile = transferReportEl.files && transferReportEl.files[0];
        if (transferReportFile) form.append("transferReport", transferReportFile);

        setBusy(true);
        try {
          statusEl.textContent = "Uploading and computing summary...";
          const res = await fetch("/excel/upload?" + qs.toString(), { method: "POST", body: form });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(JSON.stringify(json, null, 2) || ("HTTP " + res.status));
          }

          lastResult = json;
          lastConfig = cfg;
          downloadBtn.disabled = false;
          sheetInfoEl.textContent = "sheet: " + (json?.sheetName || "—");

          const perTerminal = json?.summary?.perTerminal || [];
          statusEl.innerHTML =
            '<span class="ok"><b>Done.</b></span> Terminals: <span class="mono">' +
            perTerminal.length +
            '</span> | Rows: <span class="mono">' +
            (json?.summary?.rowCount ?? json?.rows?.length ?? "") +
            "</span>";
          if (Array.isArray(json?.errors) && json.errors.length) {
            errorsEl.textContent = "Row errors (first " + json.errors.length + "):\\n" + json.errors.map(e => \`Row \${e.rowNumber}: \${e.message}\`).join("\\n");
          } else {
            errorsEl.textContent = "";
          }
          // Default view: terminal list
          setHashTerminal("");
          renderFromHash();
        } catch (e) {
          errorsEl.textContent = "Upload failed:\\n" + (e?.message || String(e));
        } finally {
          setBusy(false);
        }
      });

      downloadBtn.addEventListener("click", async () => {
        errorsEl.textContent = "";
        statusEl.textContent = "";

        const file = fileEl.files && fileEl.files[0];
        if (!file) {
          errorsEl.textContent = "Please choose an .xlsx or .csv file.";
          return;
        }

        const cfg = parseCols();
        const { terminalIdColumn, grossAmountColumn, vatColumn, feesColumn } = cfg;
        if (!terminalIdColumn || !grossAmountColumn || !vatColumn || !feesColumn) {
          errorsEl.textContent = "Columns must include 4 comma-separated values: terminal_id, gross, vat, fees";
          return;
        }

        const qs = new URLSearchParams({
          tasks: "summary",
          terminalIdColumn,
          grossAmountColumn,
          vatColumn,
          feesColumn,
          feesColumn,
          groupBy: groupingMode,
          required: [terminalIdColumn, grossAmountColumn, vatColumn, feesColumn].join(","),
        });

        const form = new FormData();
        form.append("file", file);
        const mapFile = terminalMapEl.files && terminalMapEl.files[0];
        if (mapFile) form.append("terminalMap", mapFile);
        const transferReportFile = transferReportEl.files && transferReportEl.files[0];
        if (transferReportFile) form.append("transferReport", transferReportFile);

        setBusy(true);
        try {
          statusEl.textContent = "Generating download...";
          const res = await fetch("/excel/download?" + qs.toString(), { method: "POST", body: form });
          if (!res.ok) {
            const json = await res.json().catch(() => ({}));
            throw new Error(JSON.stringify(json, null, 2) || ("HTTP " + res.status));
          }
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "pos_summary.xlsx";
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          statusEl.textContent = "Download started.";
        } catch (e) {
          errorsEl.textContent = "Download failed:\\n" + (e?.message || String(e));
        } finally {
          setBusy(false);
        }
      });

      window.addEventListener("hashchange", () => {
        renderFromHash();
      });
    </script>
  </body>
</html>`;
  }
}


