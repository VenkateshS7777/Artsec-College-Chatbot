/**
 * Google Sheets fetcher — fetches a publicly published sheet as CSV
 * and converts it to plain text for the vector store.
 *
 * HOW TO SET UP YOUR GOOGLE SHEET:
 * 1. Open your Google Sheet
 * 2. Go to File → Share → Publish to web
 * 3. Select the sheet tab you want, choose "Comma-separated values (.csv)"
 * 4. Click "Publish" and copy the URL
 * 5. Paste that URL in your .env as: GOOGLE_SHEET_CSV_URL=<paste here>
 *
 * SHEET FORMAT (recommended — 2 columns):
 * | Category        | Details                                      |
 * | Courses Offered | B.E. in Computer Science and Engineering...  |
 * | Fee Structure   | Tuition Fee: Rs. 80,000 per year...          |
 *
 * Any number of rows/columns is supported — all text is combined.
 */

const https = require('https');
const http = require('http');

// Module-level cache of structured FAQ rows — populated as a side-effect of
// fetchSheetAsText so callers can do direct keyword/question lookups.
// Shape: [{ category, keyword, question, answer }]
const _faqRows = [];

/**
 * Fetch the Google Sheet CSV and return it as formatted plain text.
 * @param {string} csvUrl - The published CSV URL from Google Sheets
 * @returns {Promise<string>} - Plain text content
 */
async function fetchSheetAsText(csvUrl) {
  const raw = await fetchUrl(csvUrl);
  const rows = parseCSV(raw);

  if (rows.length === 0) return '';

  // Find the actual header row — scan first 5 rows for the one that
  // contains both a "Question" column and an "Answer" column (FAQ format)
  // or at least looks like a header row (contains category/topic/key etc.)
  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const cells = rows[i].map(c => c.trim().toLowerCase());
    const hasQ = cells.some(c => /^question/.test(c));
    const hasA = cells.some(c => /^answer/.test(c));
    if (hasQ && hasA) { headerRowIdx = i; break; }
    if (headerRowIdx === -1 && cells.some(c => /^category|^topic|^section/.test(c))) {
      headerRowIdx = i;
    }
  }

  if (headerRowIdx === -1) {
    // No recognizable header — just join all cell values as plain text
    return rows.map(row => row.map(c => c.trim()).filter(c => c).join(' — ')).join('\n\n');
  }

  const headers = rows[headerRowIdx].map(h => h.trim());
  const hLower  = headers.map(h => h.toLowerCase());
  const startRow = headerRowIdx + 1;

  // Detect FAQ format: sheet has both a Question column and an Answer column
  const qIdx   = hLower.findIndex(h => /^question/.test(h));
  const aIdx   = hLower.findIndex(h => /^answer/.test(h));
  const catIdx = hLower.findIndex(h => /^category|^topic|^section/.test(h));
  const kwIdx  = hLower.findIndex(h => /^keyword|^intent/.test(h));

  if (qIdx !== -1 && aIdx !== -1) {
    // FAQ format — group entries by category, output Question + Answer text.
    // Also populate the module-level _faqRows cache with structured data
    // (including keyword/intent column) for direct lookup in server.js.
    const groups = {};
    const order  = [];

    // Reset cache before repopulating
    _faqRows.length = 0;

    for (let r = startRow; r < rows.length; r++) {
      const row = rows[r];
      const cat      = (catIdx !== -1 ? (row[catIdx] || '').trim() : 'General') || 'General';
      const keyword  = (kwIdx  !== -1 ? (row[kwIdx]  || '').trim() : '');
      const question = (row[qIdx] || '').trim();
      const answer   = (row[aIdx] || '').trim();
      if (!question && !answer) continue;

      // Populate structured cache for direct keyword/question lookup
      _faqRows.push({ category: cat, keyword, question, answer });

      if (!groups[cat]) { groups[cat] = []; order.push(cat); }
      groups[cat].push({ question, answer });
    }

    // Build clean plain-text output: CATEGORY heading, then Q+A pairs.
    // Questions ARE prefixed with "Q: " so buildFallbackResponse cleanLine
    // can strip them, leaving only answer text in bullet points.
    return order.map(cat => {
      const items = groups[cat].map(({ question, answer }) => {
        if (question && answer) return `Q: ${question}\nAnswer: ${answer}`;
        if (answer) return `Answer: ${answer}`;
        return `Q: ${question}`;
      }).filter(Boolean).join('\n\n');
      return `${cat.toUpperCase()}\n${items}`;
    }).join('\n\n');
  }

  // Generic header format — use header labels to prefix each value
  const lines = [];
  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r];
    const parts = [];
    for (let c = 0; c < row.length; c++) {
      const val = row[c].trim();
      if (!val) continue;
      const header = headers[c] || '';
      parts.push(header ? `${header}: ${val}` : val);
    }
    if (parts.length > 0) lines.push(parts.join('\n'));
  }
  return lines.join('\n\n');
}

/**
 * Fetch a URL and return the response body as a string.
 */
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, (res) => {
      // Follow redirects (Google Sheets uses 301, 302, and 307 redirects)
      if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307 || res.statusCode === 308) {
        return fetchUrl(res.headers.location).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} fetching Google Sheet`));
      }
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

/**
 * Simple CSV parser — handles quoted fields with commas/newlines.
 */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') { field += '"'; i++; }
      else if (ch === '"') { inQuotes = false; }
      else { field += ch; }
    } else {
      if (ch === '"') { inQuotes = true; }
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || (ch === '\r' && next === '\n')) {
        if (ch === '\r') i++;
        row.push(field); field = '';
        if (row.some(c => c.trim())) rows.push(row);
        row = [];
      } else { field += ch; }
    }
  }
  // Last field/row
  if (field || row.length) { row.push(field); if (row.some(c => c.trim())) rows.push(row); }

  return rows;
}

module.exports = { fetchSheetAsText, faqRows: _faqRows, postAdmissionToSheet, postContactToSheet };

/**
 * POST one admission row to a Google Apps Script Web App.
 * The Apps Script creates an "Admissions" sheet tab (if not present),
 * writes the header row, then appends the data row — completely separate
 * from the chatbot FAQ sheet tab.
 *
 * @param {string} scriptUrl  - Deployed Apps Script Web App URL (exec endpoint)
 * @param {object} admission  - Admission data object
 * @returns {Promise<object>} - Parsed JSON response from the script
 */
async function postAdmissionToSheet(scriptUrl, admission) {
  const body = JSON.stringify(admission);
  const url  = scriptUrl.trim();

  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https');
    const client  = isHttps ? https : http;
    const urlObj  = new URL(url);

    const options = {
      hostname: urlObj.hostname,
      path:     urlObj.pathname + urlObj.search,
      method:   'POST',
      headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    };

    const req = client.request(options, (res) => {
      // Follow redirects (Apps Script exec endpoint issues a 302)
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        return postAdmissionToSheet(res.headers.location, admission).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (_) { resolve({ raw: data }); }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * POST a contact form submission to an Apps Script Web App URL.
 * The Apps Script creates/appends to a "contact-us" sheet tab.
 */
async function postContactToSheet(scriptUrl, contact) {
  const body = JSON.stringify(contact);
  const url  = scriptUrl.trim();

  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https');
    const client  = isHttps ? https : http;
    const urlObj  = new URL(url);

    const options = {
      hostname: urlObj.hostname,
      path:     urlObj.pathname + urlObj.search,
      method:   'POST',
      headers:  { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    };

    const req = client.request(options, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        return postContactToSheet(res.headers.location, contact).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (_) { resolve({ raw: data }); }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}
