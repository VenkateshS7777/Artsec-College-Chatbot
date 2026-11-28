const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor(dbPath) {
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error connecting to database:', err);
      } else {
        console.log('Connected to SQLite database');
        this.initTables();
      }
    });
  }

  initTables() {
    // Chat history table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS chat_history (
        id TEXT PRIMARY KEY,
        message TEXT NOT NULL,
        sender TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Documents table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        filepath TEXT NOT NULL,
        content TEXT,
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Admissions table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS admissions (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        dob TEXT,
        gender TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        pincode TEXT,
        qualification TEXT,
        board_university TEXT,
        year_of_passing TEXT,
        percentage TEXT,
        course_applied TEXT NOT NULL,
        payment_reference TEXT,
        payment_status TEXT DEFAULT 'completed',
        status TEXT DEFAULT 'submitted',
        remarks TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // App config table (key-value store for dynamic settings)
    this.db.run(`
      CREATE TABLE IF NOT EXISTS app_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Contact submissions table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS contact_submissions (
        id TEXT PRIMARY KEY,
        ref_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT DEFAULT '',
        subject TEXT DEFAULT 'General',
        message TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        remarks TEXT DEFAULT '',
        resolved_by TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized');
  }

  // Chat history methods
  saveChatMessage(id, message, sender) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO chat_history (id, message, sender) VALUES (?, ?, ?)',
        [id, message, sender],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  getChatHistory(limit = 50) {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM chat_history ORDER BY timestamp DESC LIMIT ?',
        [limit],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.reverse());
        }
      );
    });
  }

  clearChatHistory() {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM chat_history', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  getContactSubmissions() {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM contact_submissions ORDER BY created_at DESC',
        [],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  saveContactSubmission(id, refId, data) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO contact_submissions (id, ref_id, name, email, phone, subject, message)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, refId, data.name, data.email, data.phone || '', data.subject || 'General', data.message],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });
  }

  updateContactStatus(id, status, remarks, resolvedBy) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `UPDATE contact_submissions SET status=?, remarks=?, resolved_by=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [status, remarks || '', resolvedBy || '', id],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });
  }

  // Document methods
  saveDocument(id, filename, filepath, content) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO documents (id, filename, filepath, content) VALUES (?, ?, ?, ?)',
        [id, filename, filepath, content],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  getAllDocuments() {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT id, filename, upload_date FROM documents ORDER BY upload_date DESC',
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  getDocumentContent(id) {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT content FROM documents WHERE id = ?',
        [id],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });
  }

  getAllDocumentContents() {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT id, filename, content FROM documents',
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  deleteDocument(id) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM documents WHERE id = ?', [id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  // ── Admissions ─────────────────────────────────────────────────────────────
  saveAdmission(id, data) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO admissions
          (id, full_name, email, phone, dob, gender, address, city, state, pincode,
           qualification, board_university, year_of_passing, percentage,
           course_applied, payment_reference, payment_status, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, data.full_name, data.email, data.phone, data.dob || '', data.gender || '',
          data.address || '', data.city || '', data.state || '', data.pincode || '',
          data.qualification || '', data.board_university || '',
          data.year_of_passing || '', data.percentage || '',
          data.course_applied, data.payment_reference || '',
          data.payment_status || 'completed', 'submitted'
        ],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });
  }

  getAllAdmissions() {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM admissions ORDER BY created_at DESC',
        (err, rows) => { if (err) reject(err); else resolve(rows); }
      );
    });
  }

  getAdmission(id) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM admissions WHERE id = ?', [id],
        (err, row) => { if (err) reject(err); else resolve(row); }
      );
    });
  }

  updateAdmissionStatus(id, status, remarks) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE admissions SET status = ?, remarks = ? WHERE id = ?',
        [status, remarks || '', id],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });
  }

  // ── App Config ─────────────────────────────────────────────────────────────
  getConfig(key) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT value FROM app_config WHERE key = ?', [key],
        (err, row) => { if (err) reject(err); else resolve(row ? row.value : null); }
      );
    });
  }

  setConfig(key, value) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO app_config (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`,
        [key, value],
        (err) => { if (err) reject(err); else resolve(); }
      );
    });
  }

  close() {
    this.db.close();
  }
}

module.exports = Database;
