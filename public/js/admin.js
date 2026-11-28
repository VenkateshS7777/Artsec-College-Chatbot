// Admin Panel Application
class AdminPanel {
    constructor() {
        this.apiUrl = 'http://localhost:5000/api';
        this.isLoggedIn = false;
        this.init();
    }

    init() {
        const session = sessionStorage.getItem('adminSession');
        if (session) {
            this.showDashboard();
        }

        const loginForm = document.getElementById('loginForm');
        if (loginForm) loginForm.addEventListener('submit', (e) => this.handleLogin(e));

        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) logoutBtn.addEventListener('click', () => this.handleLogout());

        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
    }

    // ── Tabs ────────────────────────────────────────────────────────────────
    switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById('tab-' + tabName).classList.add('active');

        if (tabName === 'sheet') {
            this.loadSheetConfig();
        }
        if (tabName === 'admissions') this.loadAdmissions();
        if (tabName === 'contacts') this.loadContactSubmissions();
    }

    // ── Auth ─────────────────────────────────────────────────────────────────
    async handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('loginError');
        try {
            const response = await fetch(`${this.apiUrl}/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            if (response.ok) {
                const data = await response.json();
                sessionStorage.setItem('adminSession', data.token);
                this.showDashboard();
            } else {
                errorDiv.textContent = 'Invalid username or password';
            }
        } catch (error) {
            errorDiv.textContent = 'Login failed. Please try again.';
        }
    }

    handleLogout() {
        sessionStorage.removeItem('adminSession');
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('adminDashboard').style.display = 'none';
        document.getElementById('loginForm').reset();
        document.getElementById('loginError').textContent = '';
    }

    showDashboard() {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('adminDashboard').style.display = 'flex';
        this.loadAdmissions();
        this.loadSheetConfig();
    }

    async loadScriptCodeBlock() {
        const block = document.getElementById('scriptCodeBlock');
        if (!block) return;
        try {
            const res  = await fetch(`${this.apiUrl}/admin/admission-script-template`);
            const code = await res.text();
            block.textContent = code;
        } catch (e) {
            block.textContent = '// Could not load template — check server connection.';
        }
    }

    // ── Admission Script URL ──────────────────────────────────────────────────
    async loadAdmissionScriptConfig() {
        try {
            const res  = await fetch(`${this.apiUrl}/admin/admission-script-config`);
            const data = await res.json();
            const inp  = document.getElementById('admScriptUrlInput');
            if (inp && data.url && !data.url.includes('YOUR_')) inp.value = data.url;
        } catch (e) { /* non-fatal */ }
    }

    async saveAdmissionScriptUrl() {
        const url       = (document.getElementById('admScriptUrlInput') || {}).value || '';
        const statusDiv = document.getElementById('admScriptStatus');
        const btn       = document.getElementById('saveAdmScriptBtn');
        statusDiv.style.display = 'none';
        if (!url.includes('script.google.com')) {
            statusDiv.textContent = '❌ Must be a script.google.com/macros/…/exec URL.';
            statusDiv.className   = 'upload-status error';
            statusDiv.style.display = 'block';
            return;
        }
        btn.disabled = true; btn.textContent = 'Saving…';
        try {
            const res  = await fetch(`${this.apiUrl}/admin/admission-script-config`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });
            const data = await res.json();
            if (res.ok) {
                statusDiv.textContent = '✅ ' + data.message;
                statusDiv.className   = 'upload-status success';
            } else {
                statusDiv.textContent = '❌ ' + (data.error || 'Failed to save URL');
                statusDiv.className   = 'upload-status error';
            }
            statusDiv.style.display = 'block';
            setTimeout(() => { statusDiv.style.display = 'none'; }, 6000);
        } catch (e) {
            statusDiv.textContent = '❌ Network error.';
            statusDiv.className   = 'upload-status error';
            statusDiv.style.display = 'block';
        } finally {
            btn.disabled = false; btn.textContent = 'Save URL';
        }
    }

    async copyScriptCode() {
        const block = document.getElementById('scriptCodeBlock');
        if (!block) return;
        const code = block.textContent;
        try {
            await navigator.clipboard.writeText(code);
            const btn = document.querySelector('.btn-copy');
            if (btn) { const orig = btn.textContent; btn.textContent = '✅ Copied!'; setTimeout(() => btn.textContent = orig, 2000); }
        } catch (_) {
            // Fallback for older browsers
            const ta = document.createElement('textarea');
            ta.value = code; document.body.appendChild(ta); ta.select();
            document.execCommand('copy'); document.body.removeChild(ta);
        }
    }

    // ── Google Sheet Panel ────────────────────────────────────────────────────────
    async loadSheetConfig() {
        try {
            const res = await fetch(`${this.apiUrl}/admin/sheet-config`);
            const data = await res.json();
            const input = document.getElementById('sheetUrlInput');
            if (input && data.url) input.value = data.url;
            if (data.lastSynced) {
                const ts = new Date(data.lastSynced).toLocaleString('en-IN');
                const el = document.getElementById('lastSyncedLabel');
                if (el) el.textContent = `Last synced: ${ts}`;
            }
            // Load iframe preview
            this.loadSheetPreview(data.embedUrl);
        } catch (e) {
            console.error('Failed to load sheet config', e);
        }
    }

    loadSheetPreview(embedUrl) {
        const wrap = document.getElementById('sheetPreviewWrap');
        if (!wrap) return;
        if (!embedUrl) {
            // Try deriving from current input
            const url = (document.getElementById('sheetUrlInput') || {}).value || '';
            const m = url.match(/\/e\/([^\/]+)\/pub/);
            embedUrl = m ? `https://docs.google.com/spreadsheets/d/e/${m[1]}/pubhtml?widget=true&headers=false` : '';
        }
        if (!embedUrl) {
            wrap.innerHTML = '<div style="padding:2rem;text-align:center;color:var(--text-secondary);">No Google Sheet URL configured. Enter a URL above and click Update.</div>';
            return;
        }
        wrap.innerHTML = `<iframe src="${embedUrl}" class="sheet-iframe" title="Google Sheet Preview" allowfullscreen></iframe>`;
    }

    async updateSheetUrl() {
        const url = (document.getElementById('sheetUrlInput') || {}).value || '';
        const statusDiv = document.getElementById('sheetUrlStatus');
        const btn = document.getElementById('updateSheetUrlBtn');
        if (!url.includes('docs.google.com/spreadsheets')) {
            statusDiv.textContent = '❌ Please enter a valid Google Sheets URL.';
            statusDiv.className = 'upload-status error';
            statusDiv.style.display = 'block';
            return;
        }
        btn.disabled = true; btn.textContent = 'Saving...';
        try {
            const res = await fetch(`${this.apiUrl}/admin/sheet-config`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });
            const data = await res.json();
            if (res.ok) {
                statusDiv.textContent = '✅ URL saved. Click "Sync to Chatbot Now" to update the chatbot.';
                statusDiv.className = 'upload-status success';
                // refresh preview
                const m = url.match(/\/e\/([^\/]+)\/pub/);
                const embedUrl = m ? `https://docs.google.com/spreadsheets/d/e/${m[1]}/pubhtml?widget=true&headers=false` : '';
                this.loadSheetPreview(embedUrl);
            } else {
                statusDiv.textContent = '❌ ' + (data.error || 'Failed to save URL');
                statusDiv.className = 'upload-status error';
            }
            statusDiv.style.display = 'block';
            setTimeout(() => { statusDiv.style.display = 'none'; }, 6000);
        } catch (e) {
            statusDiv.textContent = '❌ Network error.';
            statusDiv.className = 'upload-status error';
            statusDiv.style.display = 'block';
        } finally {
            btn.disabled = false; btn.textContent = 'Update URL';
        }
    }

    async syncSheet() {
        const statusDiv = document.getElementById('syncStatus');
        const btn = document.getElementById('syncSheetBtn');
        btn.disabled = true; btn.textContent = '⏳ Syncing...';
        statusDiv.style.display = 'none';
        try {
            const res = await fetch(`${this.apiUrl}/admin/sheet-sync`, { method: 'POST' });
            const data = await res.json();
            if (res.ok) {
                statusDiv.textContent = `✅ ${data.message} (${data.chars.toLocaleString()} characters indexed)`;
                statusDiv.className = 'upload-status success';
                const el = document.getElementById('lastSyncedLabel');
                if (el) el.textContent = `Last synced: ${new Date().toLocaleString('en-IN')}`;
                this.loadDocuments();
            } else {
                statusDiv.textContent = '❌ ' + (data.error || 'Sync failed');
                statusDiv.className = 'upload-status error';
            }
            statusDiv.style.display = 'block';
            setTimeout(() => { statusDiv.style.display = 'none'; }, 7000);
        } catch (e) {
            statusDiv.textContent = '❌ Network error during sync.';
            statusDiv.className = 'upload-status error';
            statusDiv.style.display = 'block';
        } finally {
            btn.disabled = false; btn.textContent = '🔄 Sync Sheet to Chatbot';
        }
    }

    async reloadKnowledgeBase() {
        const statusDiv = document.getElementById('kbReloadStatus');
        const btn = document.getElementById('reloadKbBtn');
        btn.disabled = true; btn.textContent = '⏳ Reloading...';
        if (statusDiv) statusDiv.style.display = 'none';
        try {
            const res = await fetch(`${this.apiUrl}/admin/reload-knowledge-base`, { method: 'POST' });
            const data = await res.json();
            if (res.ok) {
                statusDiv.textContent = `✅ ${data.message} (${data.chars.toLocaleString()} characters indexed)`;
                statusDiv.className = 'upload-status success';
            } else {
                statusDiv.textContent = '❌ ' + (data.error || 'Reload failed');
                statusDiv.className = 'upload-status error';
            }
            statusDiv.style.display = 'block';
            setTimeout(() => { statusDiv.style.display = 'none'; }, 7000);
        } catch (e) {
            statusDiv.textContent = '❌ Network error during reload.';
            statusDiv.className = 'upload-status error';
            statusDiv.style.display = 'block';
        } finally {
            btn.disabled = false; btn.textContent = '📚 Reload Knowledge Base';
        }
    }

    // ── Admissions Panel ──────────────────────────────────────────────────────
    _admissionsData = [];

    async loadAdmissions() {
        const wrap = document.getElementById('admissionsWrap');
        if (!wrap) return;
        wrap.innerHTML = '<div class="loading">Loading admissions...</div>';
        try {
            const res = await fetch(`${this.apiUrl}/admin/admissions`);
            const data = await res.json();
            this._admissionsData = data.admissions || [];
            this._renderAdmissions(this._admissionsData);
        } catch (e) {
            wrap.innerHTML = '<p class="error">Failed to load admissions. Please try again.</p>';
        }
    }

    filterAdmissions() {
        const q      = (document.getElementById('admFilterInput')?.value || '').toLowerCase();
        const status = document.getElementById('admStatusFilter')?.value || '';
        const filtered = this._admissionsData.filter(a => {
            const matchQ = !q || [a.id, a.full_name, a.email, a.course_applied]
                .some(v => (v || '').toLowerCase().includes(q));
            const matchS = !status || a.status === status;
            return matchQ && matchS;
        });
        this._renderAdmissions(filtered, true);
    }

    _renderAdmissions(adms, isFiltered = false) {
        const wrap = document.getElementById('admissionsWrap');
        if (!wrap) return;

        const src = isFiltered ? this._admissionsData : adms;
        const counts = { submitted:0, under_review:0, approved:0, rejected:0, waitlisted:0 };
        src.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });
        document.getElementById('adm-total').textContent = src.length;
        document.getElementById('adm-submitted').textContent = counts.submitted;
        document.getElementById('adm-review').textContent = counts.under_review;
        document.getElementById('adm-approved').textContent = counts.approved;
        document.getElementById('adm-rejected').textContent = counts.rejected;

        if (adms.length === 0) {
            wrap.innerHTML = '<p style="text-align:center;color:var(--text-secondary);padding:2rem;">No admission applications found.</p>';
            return;
        }

        const statusBadge = s => {
            const map = { submitted:'badge-blue', under_review:'badge-orange', approved:'badge-green', rejected:'badge-red', waitlisted:'badge-purple' };
            const label = s.replace('_',' ').replace(/\b\w/g, c => c.toUpperCase());
            return `<span class="badge ${map[s] || 'badge-blue'}">${label}</span>`;
        };

        const f = (label, val) =>
            `<div class="detail-field"><span class="df-label">${label}</span><span class="df-value">${this.esc(val) || '—'}</span></div>`;

        const toIST = raw => {
            const s = String(raw);
            const dt = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z');
            return {
                date: dt.toLocaleDateString('en-IN', { timeZone:'Asia/Kolkata', day:'2-digit', month:'short', year:'numeric' }),
                time: dt.toLocaleTimeString('en-IN', { timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hour12:true })
            };
        };

        const rows = adms.map(a => {
            const { date: dateStr, time: timeStr } = toIST(a.created_at);
            const shortId = a.id.slice(-8).toUpperCase();
            return `
            <tr class="adm-summary-row">
                <td style="font-size:.78rem;font-weight:700;color:var(--primary-color);white-space:nowrap;font-family:monospace;">
                    <span title="${this.esc(a.id)}">${shortId}</span>
                </td>
                <td><strong>${this.esc(a.full_name)}</strong><br><small style="color:var(--text-secondary);">${this.esc(a.email)}</small></td>
                <td style="font-size:.85rem;max-width:180px;">${this.esc(a.course_applied || '—')}</td>
                <td>${statusBadge(a.status)}</td>
                <td style="font-size:.82rem;">${dateStr}<br><small>${timeStr}</small></td>
                <td>
                    <select class="status-select" onchange="adminPanel.updateAdmissionStatus('${a.id}', this.value)">
                        <option value="">Update status</option>
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="approved">Approved</option>
                        <option value="waitlisted">Waitlisted</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </td>
                <td><button class="detail-btn" onclick="adminPanel.toggleDetail('${a.id}')">🔍 View Details</button></td>
            </tr>
            <tr id="detail-${a.id}" class="detail-row" style="display:none;">
                <td colspan="7">
                    <div class="detail-panel">
                        <div class="detail-section">
                            <div class="detail-section-title">🪪 Personal Information</div>
                            <div class="detail-grid">
                                ${f('Application ID', a.id)}
                                ${f('Full Name', a.full_name)}
                                ${f('Email', a.email)}
                                ${f('Phone', a.phone)}
                                ${f('Date of Birth', a.dob)}
                                ${f('Gender', a.gender)}
                            </div>
                        </div>
                        <div class="detail-section">
                            <div class="detail-section-title">📍 Address</div>
                            <div class="detail-grid">
                                ${f('Address', a.address)}
                                ${f('City', a.city)}
                                ${f('State', a.state)}
                                ${f('Pincode', a.pincode)}
                            </div>
                        </div>
                        <div class="detail-section">
                            <div class="detail-section-title">🎓 Academic Details</div>
                            <div class="detail-grid">
                                ${f('Qualification', a.qualification)}
                                ${f('Board / University', a.board_university)}
                                ${f('Year of Passing', a.year_of_passing)}
                                ${f('Percentage / CGPA', a.percentage)}
                                ${f('Course Applied', a.course_applied)}
                            </div>
                        </div>
                        <div class="detail-section">
                            <div class="detail-section-title">💳 Payment & Application</div>
                            <div class="detail-grid">
                                ${f('Payment Reference', a.payment_reference)}
                                ${f('Payment Status', a.payment_status)}
                                <div class="detail-field"><span class="df-label">Application Status</span><span class="df-value">${statusBadge(a.status)}</span></div>
                                ${f('Submitted At (IST)', dateStr + ' ' + timeStr)}
                            </div>
                        </div>
                    </div>
                </td>
            </tr>`;
        }).join('');

        wrap.innerHTML = `<div style="overflow-x:auto;">
            <table class="adm-table">
                <thead>
                    <tr>
                        <th>App ID</th><th>Applicant</th><th>Course Applied</th>
                        <th>Status</th><th>Date Applied (IST)</th><th>Update Status</th><th>Details</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table></div>`;
    }
    toggleDetail(id) {
        const row = document.getElementById('detail-' + id);
        if (!row) return;
        const summaryRow = row.previousElementSibling;
        const btn = summaryRow && summaryRow.querySelector('.detail-btn');
        if (row.style.display === 'none') {
            row.style.display = 'table-row';
            if (btn) btn.textContent = '✖ Close';
        } else {
            row.style.display = 'none';
            if (btn) btn.textContent = '🔍 View Details';
        }
    }

    async updateAdmissionStatus(id, status) {
        if (!status) return;
        const statusDiv = document.getElementById('admStatus');
        try {
            const res = await fetch(`${this.apiUrl}/admin/admissions/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            if (res.ok) {
                statusDiv.textContent = `✅ Status updated to "${status.replace('_',' ')}"`;
                statusDiv.className = 'upload-status success';
                statusDiv.style.display = 'block';
                setTimeout(() => this.loadAdmissions(), 600);
            } else {
                statusDiv.textContent = '❌ Failed to update status.';
                statusDiv.className = 'upload-status error';
                statusDiv.style.display = 'block';
            }
            setTimeout(() => { statusDiv.style.display = 'none'; }, 4000);
        } catch (e) {
            statusDiv.textContent = '❌ Network error.';
            statusDiv.className = 'upload-status error';
            statusDiv.style.display = 'block';
        }
    }

    esc(str) {
        if (!str) return '';
        return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    // ── Contact Us Submissions ───────────────────────────────────────────────
    _contactData = [];   // cache for filtering

    async loadContactSubmissions() {
        const wrap = document.getElementById('contactsWrap');
        if (!wrap) return;
        wrap.innerHTML = '<div class="loading">Loading contact submissions...</div>';
        try {
            const res  = await fetch(`${this.apiUrl}/admin/contact-submissions`);
            const data = await res.json();
            this._contactData = data.submissions || [];
            this._renderContacts(this._contactData);
        } catch (e) {
            wrap.innerHTML = '<p class="error">Failed to load contact submissions. Please try again.</p>';
        }
    }

    filterContacts() {
        const q       = (document.getElementById('contactFilterInput')?.value || '').toLowerCase();
        const status  = document.getElementById('contactStatusFilter')?.value || '';
        const filtered = this._contactData.filter(s => {
            const matchQ = !q || [s.ref_id, s.name, s.email, s.subject, s.message]
                .some(v => (v || '').toLowerCase().includes(q));
            const matchS = !status || s.status === status;
            return matchQ && matchS;
        });
        this._renderContacts(filtered);
    }

    _renderContacts(subs) {
        const wrap = document.getElementById('contactsWrap');
        if (!wrap) return;

        // Update counters
        const counts = { pending:0, in_progress:0, resolved:0, no_response:0 };
        this._contactData.forEach(s => { if (counts[s.status] !== undefined) counts[s.status]++; });
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        set('ct-total',    this._contactData.length);
        set('ct-pending',  counts.pending);
        set('ct-inprog',   counts.in_progress);
        set('ct-resolved', counts.resolved);
        set('ct-noresp',   counts.no_response);

        if (subs.length === 0) {
            wrap.innerHTML = '<p style="text-align:center;color:var(--text-secondary);padding:2rem;">No contact submissions found.</p>';
            return;
        }

        const statusBadge = s => {
            const map = { pending:'badge-orange', in_progress:'badge-blue', resolved:'badge-green', no_response:'badge-red' };
            const label = s.replace('_',' ').replace(/\b\w/g, c => c.toUpperCase());
            return `<span class="badge ${map[s] || 'badge-orange'}">${label}</span>`;
        };

        // IST time helper — SQLite stores UTC as "YYYY-MM-DD HH:MM:SS"
        const toIST = raw => {
            if (!raw) return { date: '—', time: '' };
            const dt = new Date(raw.replace(' ', 'T') + 'Z');
            return {
                date: dt.toLocaleDateString('en-IN', { timeZone:'Asia/Kolkata', day:'2-digit', month:'short', year:'numeric' }),
                time: dt.toLocaleTimeString('en-IN', { timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hour12:true })
            };
        };

        const rows = subs.map(s => {
            const { date, time } = toIST(s.created_at);
            const updIST = s.updated_at !== s.created_at ? toIST(s.updated_at) : null;
            return `
            <tr class="adm-summary-row">
                <td style="font-size:.78rem;font-weight:700;color:var(--primary-color);white-space:nowrap;">${this.esc(s.ref_id)}</td>
                <td style="font-size:.82rem;white-space:nowrap;">${date}<br><small style="color:var(--text-secondary);">${time}</small></td>
                <td><strong>${this.esc(s.name)}</strong><br><small><a href="mailto:${this.esc(s.email)}" style="color:var(--primary-color);">${this.esc(s.email)}</a></small></td>
                <td style="font-size:.85rem;">${this.esc(s.phone) || '<span style="color:var(--text-secondary);">—</span>'}</td>
                <td><span class="badge badge-blue" style="font-size:.75rem;">${this.esc(s.subject)}</span></td>
                <td style="max-width:220px;font-size:.87rem;word-break:break-word;">${this.esc(s.message)}</td>
                <td>${statusBadge(s.status)}</td>
                <td>
                    <button class="detail-btn" onclick="adminPanel.toggleContactUpdate('${s.id}')">✏️ Update</button>
                </td>
            </tr>
            <tr id="cu-${s.id}" style="display:none;">
                <td colspan="8">
                    <div class="detail-panel">
                        <div class="detail-section">
                            <div class="detail-section-title">📋 Update Status & Staff Notes</div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:.8rem;">
                                <div>
                                    <label style="font-size:.78rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:.3rem;">Status</label>
                                    <select id="cu-status-${s.id}" style="width:100%;padding:.6rem;border:2px solid var(--border-color);border-radius:7px;font-size:.9rem;background:#fff;">
                                        <option value="pending"     ${s.status==='pending'     ?'selected':''}>🕐 Pending</option>
                                        <option value="in_progress" ${s.status==='in_progress' ?'selected':''}>🔄 In Progress</option>
                                        <option value="resolved"    ${s.status==='resolved'    ?'selected':''}>✅ Resolved</option>
                                        <option value="no_response" ${s.status==='no_response' ?'selected':''}>📵 No Response</option>
                                    </select>
                                </div>
                                <div>
                                    <label style="font-size:.78rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:.3rem;">Resolved / Handled By</label>
                                    <input type="text" id="cu-by-${s.id}" value="${this.esc(s.resolved_by || '')}"
                                        placeholder="Staff name who called / resolved…"
                                        style="width:100%;padding:.6rem;border:2px solid var(--border-color);border-radius:7px;font-size:.9rem;box-sizing:border-box;">
                                </div>
                            </div>
                            <div style="margin-bottom:.8rem;">
                                <label style="font-size:.78rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.4px;display:block;margin-bottom:.3rem;">Staff Remarks / Call Notes</label>
                                <textarea id="cu-remarks-${s.id}" rows="3"
                                    placeholder="Add notes about the call, resolution details, follow-up actions…"
                                    style="width:100%;padding:.6rem;border:2px solid var(--border-color);border-radius:7px;font-size:.9rem;resize:vertical;font-family:inherit;box-sizing:border-box;">${this.esc(s.remarks || '')}</textarea>
                            </div>
                            ${updIST ? `<p style="font-size:.78rem;color:var(--text-secondary);margin-bottom:.6rem;">Last updated: ${updIST.date} ${updIST.time}${s.resolved_by ? ' by <strong>' + this.esc(s.resolved_by) + '</strong>' : ''}</p>` : ''}
                            <div style="display:flex;gap:.7rem;">
                                <button class="btn-primary" style="padding:.5rem 1.2rem;font-size:.88rem;"
                                    onclick="adminPanel.saveContactUpdate('${s.id}')">💾 Save Update</button>
                                <button class="btn-secondary" style="padding:.5rem 1rem;font-size:.88rem;"
                                    onclick="adminPanel.toggleContactUpdate('${s.id}')">✖ Cancel</button>
                            </div>
                        </div>
                    </div>
                </td>
            </tr>`;
        }).join('');

        wrap.innerHTML = `<div style="overflow-x:auto;">
            <table class="adm-table">
                <thead><tr>
                    <th>Ref ID</th><th>Date &amp; Time (IST)</th><th>Name / Email</th>
                    <th>Phone</th><th>Subject</th><th>Message</th><th>Status</th><th>Action</th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table></div>`;
    }

    toggleContactUpdate(id) {
        const row = document.getElementById('cu-' + id);
        if (!row) return;
        const summaryRow = row.previousElementSibling;
        const btn = summaryRow?.querySelector('.detail-btn');
        if (row.style.display === 'none') {
            row.style.display = 'table-row';
            if (btn) btn.textContent = '✖ Close';
        } else {
            row.style.display = 'none';
            if (btn) btn.textContent = '✏️ Update';
        }
    }

    async saveContactUpdate(id) {
        const status     = document.getElementById(`cu-status-${id}`)?.value || 'pending';
        const resolvedBy = document.getElementById(`cu-by-${id}`)?.value.trim() || '';
        const remarks    = document.getElementById(`cu-remarks-${id}`)?.value.trim() || '';
        const statusDiv  = document.getElementById('contactUpdateStatus');
        try {
            const res  = await fetch(`${this.apiUrl}/admin/contact-submissions/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, remarks, resolved_by: resolvedBy })
            });
            const data = await res.json();
            if (res.ok) {
                if (statusDiv) {
                    statusDiv.textContent = `✅ ${data.message}`;
                    statusDiv.className = 'upload-status success';
                    statusDiv.style.display = 'block';
                    setTimeout(() => { statusDiv.style.display = 'none'; }, 4000);
                }
                await this.loadContactSubmissions();
            } else {
                if (statusDiv) {
                    statusDiv.textContent = `❌ ${data.error || 'Failed to update'}`;
                    statusDiv.className = 'upload-status error';
                    statusDiv.style.display = 'block';
                }
            }
        } catch (e) {
            if (statusDiv) {
                statusDiv.textContent = '❌ Network error.';
                statusDiv.className = 'upload-status error';
                statusDiv.style.display = 'block';
            }
        }
    }

    // Contact Sheet Script methods
    async loadContactScriptCodeBlock() {
        const block = document.getElementById('contactScriptCodeBlock');
        if (!block) return;
        try {
            const res  = await fetch(`${this.apiUrl}/admin/contact-script-template`);
            const code = await res.text();
            block.textContent = code;
        } catch (e) {
            block.textContent = '// Could not load template — check server connection.';
        }
    }

    async loadContactScriptConfig() {
        try {
            const res  = await fetch(`${this.apiUrl}/admin/contact-script-config`);
            const data = await res.json();
            const inp  = document.getElementById('contactScriptUrlInput');
            if (inp && data.url && !data.url.includes('YOUR_')) inp.value = data.url;
        } catch (e) { /* non-fatal */ }
    }

    async saveContactScriptUrl() {
        const url       = (document.getElementById('contactScriptUrlInput') || {}).value || '';
        const statusDiv = document.getElementById('contactScriptStatus');
        const btn       = document.getElementById('saveContactScriptBtn');
        statusDiv.style.display = 'none';
        if (!url.includes('script.google.com')) {
            statusDiv.textContent = 'Must be a script.google.com/macros/.../exec URL.';
            statusDiv.className   = 'upload-status error';
            statusDiv.style.display = 'block';
            return;
        }
        btn.disabled = true; btn.textContent = 'Saving...';
        try {
            const res  = await fetch(`${this.apiUrl}/admin/contact-script-config`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });
            const data = await res.json();
            if (res.ok) {
                statusDiv.textContent = data.message;
                statusDiv.className   = 'upload-status success';
            } else {
                statusDiv.textContent = data.error || 'Failed to save URL';
                statusDiv.className   = 'upload-status error';
            }
            statusDiv.style.display = 'block';
            setTimeout(() => { statusDiv.style.display = 'none'; }, 6000);
        } catch (e) {
            statusDiv.textContent = 'Network error.';
            statusDiv.className   = 'upload-status error';
            statusDiv.style.display = 'block';
        } finally {
            btn.disabled = false; btn.textContent = 'Save URL';
        }
    }

    async copyContactScriptCode() {
        const block = document.getElementById('contactScriptCodeBlock');
        if (!block) return;
        const code = block.textContent;
        try {
            await navigator.clipboard.writeText(code);
            const btn = block.closest('.setup-step-body').querySelector('.btn-copy');
            if (btn) { const orig = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = orig, 2000); }
        } catch (_) {
            const ta = document.createElement('textarea');
            ta.value = code; document.body.appendChild(ta); ta.select();
            document.execCommand('copy'); document.body.removeChild(ta);
        }
    }
}

// Initialize admin panel when DOM is ready
let adminPanel;
document.addEventListener('DOMContentLoaded', () => {
    adminPanel = new AdminPanel();
});
