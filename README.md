# ARTSEC College Chat Support

Chatbot for **ARTSEC College of Engineering & Technology**. Students can ask about courses, fees, admissions, hostel, placements, etc. Answers come from the college info file (and optionally a Google Sheet), not from an external AI API.

There's also an admission form, a contact form, and a small admin panel for managing sheet sync and submissions.

## Stack

- **Frontend:** HTML, CSS, vanilla JS
- **Backend:** Node.js + Express
- **Database:** SQLite
- **Search:** local keyword / TF-IDF style matching over document chunks
- **Optional:** Google Sheets (FAQ CSV sync + Apps Script for form dumps)

## Setup

Needs Node.js 18+.

```bash
npm install
```

Copy `.env.example` to `.env` if you don't already have one. Minimum you care about:

```env
PORT=5000
```

Admin logins are hardcoded in `server.js` for now:

- `admin` / `admin123`
- `new` / `new`

Optional Google stuff (leave blank if you're not using it):

```env
GOOGLE_SHEET_CSV_URL=
GOOGLE_ADMISSION_SCRIPT_URL=
GOOGLE_CONTACT_SCRIPT_URL=
```

Start:

```bash
npm start
```

Then open:

| Page | URL |
|------|-----|
| Chat | http://localhost:5000 |
| Admin | http://localhost:5000/admin.html |
| Admission form | http://localhost:5000/admission.html |
| Contact form | http://localhost:5000/contact.html |

For local reload during changes: `npm run dev` (nodemon).

## How answers work

1. User sends a message from the chat page.
2. Server looks through the knowledge base (seeded from `collage_info.txt`, or from a Google Sheet if configured).
3. Relevant chunks are pulled out and turned into a reply.
4. Chat is stored in SQLite.

If nothing useful matches, it says it doesn't have that info instead of making something up.

On first run with an empty DB, the app loads the sheet CSV (if `GOOGLE_SHEET_CSV_URL` is set) or falls back to `collage_info.txt`.

## What you can do

**Chat**
- Ask college-related questions
- Use suggested questions from the sidebar
- Load / clear chat history
- Dark / light theme

**Admission** (`admission.html`)
- Multi-step application form
- Saved in the database (and pushed to Sheets if Apps Script URL is set)
- Payment step is simulated (demo only, not a real gateway)

**Contact** (`contact.html`)
- Simple enquiry form → DB (+ optional Sheets)

**Admin**
- Google Sheet URL + sync / reload local knowledge base
- View admission applications and update status
- View contact submissions and update status

Document upload APIs exist on the backend (`POST /api/admin/upload`, etc.), but the admin UI currently focuses on sheet sync and form submissions. For day-to-day content, edit `collage_info.txt` or sync from the sheet, then hit reload in admin.

## Project layout

```
server.js                 # Express app + routes
collage_info.txt          # Default college knowledge
.env / .env.example

public/
  index.html              # Chat
  admin.html              # Admin
  admission.html
  contact.html
  css/  js/

utils/
  database.js
  documentProcessor.js    # PDF / text parsing
  vectorStore.js          # Local search index
  googleSheets.js

database/                 # SQLite file (created at runtime)
uploads/                  # Uploaded files (if you use the upload API)
```

## Useful API bits

Most of these are used by the pages above; listed here if you're poking around with Postman or curl.

```
POST /api/chat
GET  /api/suggested-questions
GET  /api/chat/history
DELETE /api/chat/history

POST /api/admin/login
GET/PUT /api/admin/sheet-config
POST /api/admin/sheet-sync
POST /api/admin/reload-knowledge-base
GET  /api/admin/admissions
PATCH /api/admin/admissions/:id/status
GET  /api/admin/contact-submissions
PATCH /api/admin/contact-submissions/:id/status

POST /api/admission
POST /api/contact
GET  /api/health
```

## Notes

- `openai` is in `package.json` from an earlier approach. The running app does **not** call OpenAI; replies are built from the local documents / sheet data.
- Change the default admin passwords before putting this on a public server.
- Admission “payment” is fake — fine for demos, not for real money.
- `npm run install-all` mentions a `client/` folder that isn't in this repo; ignore it and use plain `npm install`.

## License

MIT
