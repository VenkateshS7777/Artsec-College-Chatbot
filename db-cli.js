#!/usr/bin/env node

/**
 * SQLite Database CLI Tool
 * Provides interactive access to the college chat support database
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const readline = require('readline');

const dbPath = path.join(__dirname, 'database', 'chat.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error connecting to database:', err);
    process.exit(1);
  }
  console.log('✅ Connected to SQLite database');
  console.log(`📂 Database path: ${dbPath}\n`);
  showHelp();
  startREPL();
});

function showHelp() {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('  SQLite Database CLI - College Chat Support System');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('\nAvailable Commands:');
  console.log('  1. chat-history          - View all chat messages');
  console.log('  2. documents             - View all uploaded documents');
  console.log('  3. clear-history         - Clear all chat history');
  console.log('  4. document-details <id> - View specific document content');
  console.log('  5. stats                 - Show database statistics');
  console.log('  6. sql <query>           - Execute custom SQL query');
  console.log('  7. help                  - Show this help message');
  console.log('  8. exit                  - Exit the CLI');
  console.log('═══════════════════════════════════════════════════════════════\n');
}

function startREPL() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const prompt = () => {
    rl.question('db> ', (input) => {
      const command = input.trim().toLowerCase();

      if (command === 'exit') {
        console.log('\n👋 Goodbye!');
        db.close();
        rl.close();
        process.exit(0);
      } else if (command === 'help') {
        showHelp();
      } else if (command === 'chat-history') {
        getChatHistory();
      } else if (command === 'documents') {
        getDocuments();
      } else if (command === 'stats') {
        getStats();
      } else if (command === 'clear-history') {
        clearHistory();
      } else if (command.startsWith('document-details ')) {
        const docId = command.replace('document-details ', '').trim();
        getDocumentDetails(docId);
      } else if (command.startsWith('sql ')) {
        const query = command.replace('sql ', '');
        executeSql(query);
      } else if (command !== '') {
        console.log('❌ Unknown command. Type "help" for available commands.');
      }

      setTimeout(prompt, 100);
    });
  };

  prompt();
}

function getChatHistory() {
  console.log('\n📋 Chat History:');
  console.log('═══════════════════════════════════════════════════════════════');

  db.all(
    `SELECT id, sender, message, timestamp FROM chat_history ORDER BY timestamp ASC`,
    (err, rows) => {
      if (err) {
        console.error('❌ Error:', err);
        return;
      }

      if (rows.length === 0) {
        console.log('No chat history found.');
      } else {
        rows.forEach((row, idx) => {
          console.log(`\n[${idx + 1}] ${row.sender.toUpperCase()}`);
          console.log(`    Time: ${row.timestamp}`);
          console.log(`    ID: ${row.id}`);
          console.log(`    Message: ${row.message.substring(0, 100)}${row.message.length > 100 ? '...' : ''}`);
        });
        console.log(`\n📊 Total messages: ${rows.length}`);
      }
      console.log('═══════════════════════════════════════════════════════════════\n');
    }
  );
}

function getDocuments() {
  console.log('\n📄 Uploaded Documents:');
  console.log('═══════════════════════════════════════════════════════════════');

  db.all(
    `SELECT id, filename, upload_date FROM documents ORDER BY upload_date DESC`,
    (err, rows) => {
      if (err) {
        console.error('❌ Error:', err);
        return;
      }

      if (rows.length === 0) {
        console.log('No documents found.');
      } else {
        rows.forEach((row, idx) => {
          console.log(`\n[${idx + 1}] ${row.filename}`);
          console.log(`    ID: ${row.id}`);
          console.log(`    Uploaded: ${row.upload_date}`);
        });
        console.log(`\n📊 Total documents: ${rows.length}`);
      }
      console.log('═══════════════════════════════════════════════════════════════\n');
    }
  );
}

function getDocumentDetails(docId) {
  console.log('\n📖 Document Details:');
  console.log('═══════════════════════════════════════════════════════════════');

  db.get(
    `SELECT id, filename, content, upload_date FROM documents WHERE id = ?`,
    [docId],
    (err, row) => {
      if (err) {
        console.error('❌ Error:', err);
        return;
      }

      if (!row) {
        console.log('❌ Document not found.');
      } else {
        console.log(`Filename: ${row.filename}`);
        console.log(`ID: ${row.id}`);
        console.log(`Uploaded: ${row.upload_date}`);
        console.log(`Content Length: ${row.content.length} characters`);
        console.log('\n--- Content Preview ---');
        console.log(row.content.substring(0, 500));
        if (row.content.length > 500) {
          console.log('\n... (truncated - full content is ' + row.content.length + ' characters)');
        }
      }
      console.log('═══════════════════════════════════════════════════════════════\n');
    }
  );
}

function getStats() {
  console.log('\n📊 Database Statistics:');
  console.log('═══════════════════════════════════════════════════════════════');

  db.all(
    `SELECT 'chat_history' as table_name, COUNT(*) as count FROM chat_history
     UNION ALL
     SELECT 'documents', COUNT(*) FROM documents`,
    (err, rows) => {
      if (err) {
        console.error('❌ Error:', err);
        return;
      }

      let totalChats = 0;
      let totalDocs = 0;

      rows.forEach((row) => {
        if (row.table_name === 'chat_history') {
          totalChats = row.count;
          console.log(`\n💬 Chat Messages: ${row.count}`);
        } else if (row.table_name === 'documents') {
          totalDocs = row.count;
          console.log(`📄 Documents: ${row.count}`);
        }
      });

      console.log(`\n📈 Total Records: ${totalChats + totalDocs}`);
      console.log('═══════════════════════════════════════════════════════════════\n');
    }
  );
}

function clearHistory() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  rl.question('⚠️  Are you sure you want to clear chat history? (yes/no): ', (answer) => {
    rl.close();
    if (answer.toLowerCase() === 'yes') {
      db.run('DELETE FROM chat_history', (err) => {
        if (err) {
          console.error('❌ Error:', err);
        } else {
          console.log('✅ Chat history cleared successfully!\n');
        }
      });
    } else {
      console.log('❌ Operation cancelled.\n');
    }
  });
}

function executeSql(query) {
  console.log('\n🔍 Executing SQL Query:');
  console.log('═══════════════════════════════════════════════════════════════');

  db.all(query, (err, rows) => {
    if (err) {
      console.error('❌ SQL Error:', err.message);
    } else {
      if (rows.length === 0) {
        console.log('No results found.');
      } else {
        console.table(rows);
      }
      console.log(`\n📊 Rows returned: ${rows.length}`);
    }
    console.log('═══════════════════════════════════════════════════════════════\n');
  });
}
