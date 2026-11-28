# Project Structure Visualization

## 📊 Directory Tree

```
college-chat-support/
│
├── 📄 Configuration & Setup Files
│   ├── package.json           # Dependencies and npm scripts
│   ├── .env                   # Environment variables (API keys)
│   ├── .env.example           # Template for .env
│   ├── .gitignore             # Git ignore rules
│   └── install.ps1            # Automated setup script (PowerShell)
│
├── 📄 Documentation (4 comprehensive guides)
│   ├── README.md              # Main documentation (2000+ lines)
│   ├── SETUP.md               # Quick setup guide
│   ├── QUICK_REFERENCE.md     # Command cheat sheet
│   ├── TESTING_GUIDE.md       # Testing instructions (60+ tests)
│   └── PROJECT_SUMMARY.md     # This summary document
│
├── 📄 server.js               # Main Express server
│   └── Contains:
│       ├── API route handlers
│       ├── OpenAI integration
│       ├── File upload logic
│       ├── Admin authentication
│       └── Error handling
│
├── 📁 utils/                  # Backend Utilities (3 modules)
│   │
│   ├── 📄 database.js
│   │   └── Features:
│   │       ├── SQLite connection
│   │       ├── Chat history CRUD
│   │       ├── Document storage
│   │       └── Database initialization
│   │
│   ├── 📄 documentProcessor.js
│   │   └── Features:
│   │       ├── PDF text extraction
│   │       ├── Text file reading
│   │       ├── Content cleaning
│   │       └── Text chunking
│   │
│   └── 📄 vectorStore.js
│       └── Features:
│           ├── Document indexing
│           ├── Semantic search
│           ├── Similarity scoring
│           └── Context retrieval
│
├── 📁 public/                 # Frontend Files
│   │
│   ├── 📄 index.html          # Main Chat Interface
│   │   └── Sections:
│   │       ├── Header (theme toggle)
│   │       ├── Sidebar (questions, history)
│   │       ├── Chat area (messages)
│   │       ├── Input form
│   │       └── Footer
│   │
│   ├── 📄 admin.html          # Admin Dashboard
│   │   └── Sections:
│   │       ├── Login screen
│   │       ├── Upload section
│   │       ├── Documents list
│   │       ├── Statistics
│   │       └── Instructions
│   │
│   ├── 📁 css/                # Stylesheets
│   │   │
│   │   ├── 📄 style.css       # Chat interface styles
│   │   │   └── Includes:
│   │   │       ├── Theme variables (light/dark)
│   │   │       ├── Layout (flexbox/grid)
│   │   │       ├── Components (messages, input)
│   │   │       ├── Animations
│   │   │       └── Responsive breakpoints
│   │   │
│   │   └── 📄 admin.css       # Admin panel styles
│   │       └── Includes:
│   │           ├── Login form
│   │           ├── Upload UI
│   │           ├── Document cards
│   │           ├── Statistics grid
│   │           └── Responsive design
│   │
│   └── 📁 js/                 # JavaScript Modules
│       │
│       ├── 📄 theme.js        # Theme Toggle
│       │   └── Functions:
│       │       ├── Load saved theme
│       │       ├── Toggle light/dark
│       │       ├── Update icon
│       │       └── Save preference
│       │
│       ├── 📄 chat.js         # Chat Application
│       │   └── Functions:
│       │       ├── Load suggested questions
│       │       ├── Send messages
│       │       ├── Receive AI responses
│       │       ├── Display messages
│       │       ├── Load history
│       │       ├── Clear history
│       │       └── Handle errors
│       │
│       └── 📄 admin.js        # Admin Panel
│           └── Functions:
│               ├── Login/logout
│               ├── Upload documents
│               ├── List documents
│               ├── Delete documents
│               ├── Show notifications
│               └── Update statistics
│
├── 📁 sample-data/            # Example Data
│   └── 📄 college-info.txt    # Comprehensive college information
│       └── Contains:
│           ├── College overview
│           ├── Courses (UG, PG, MBA, Diploma)
│           ├── Fee structure
│           ├── Admission procedures
│           ├── Hostel facilities
│           ├── Exam schedules
│           ├── Placement details
│           ├── Scholarships
│           ├── Contact info
│           ├── Campus facilities
│           └── FAQs (20+)
│
├── 📁 uploads/                # Document Storage (created on first run)
│   └── [User uploaded PDFs and text files]
│
└── 📁 database/               # SQLite Database (created on first run)
    └── 📄 chat.db             # Database file
        └── Tables:
            ├── chat_history   # [id, message, sender, timestamp]
            └── documents      # [id, filename, filepath, content, upload_date]
```

---

## 🔄 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INTERACTIONS                         │
└─────────────────────────────────────────────────────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
                    ▼                         ▼
        ┌─────────────────────┐   ┌─────────────────────┐
        │   STUDENT PORTAL    │   │    ADMIN PANEL      │
        │   (index.html)      │   │   (admin.html)      │
        └──────────┬──────────┘   └──────────┬──────────┘
                   │                          │
                   │  Chat Messages           │  Upload Docs
                   │  Theme Toggle            │  Manage Docs
                   │  View History            │  View Stats
                   │                          │
                   ▼                          ▼
        ┌─────────────────────────────────────────────┐
        │         EXPRESS SERVER (server.js)           │
        │  ┌────────────────────────────────────────┐ │
        │  │         API ENDPOINTS                  │ │
        │  │  • POST /api/chat                      │ │
        │  │  • GET /api/chat/history               │ │
        │  │  • POST /api/admin/upload              │ │
        │  │  • GET /api/admin/documents            │ │
        │  └────────────────────────────────────────┘ │
        └─────────────────┬──────────────┬────────────┘
                          │              │
              ┌───────────┴──┐       ┌──┴───────────┐
              ▼              ▼       ▼              ▼
    ┌─────────────┐  ┌──────────────────┐  ┌─────────────┐
    │  DATABASE   │  │  VECTOR STORE    │  │  OPENAI API │
    │ (SQLite)    │  │  (vectorStore)   │  │             │
    │             │  │                  │  │             │
    │ • chat_     │  │ • Index docs     │  │ • GPT-3.5   │
    │   history   │  │ • Search         │  │ • Generate  │
    │ • documents │  │ • Score          │  │   responses │
    └─────────────┘  └──────────────────┘  └─────────────┘
              │              │                     │
              │              │                     │
              └──────────────┴─────────────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  AI RESPONSE    │
                    │  (with context) │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  USER SEES      │
                    │  ANSWER         │
                    └─────────────────┘
```

---

## 🔧 Component Interaction Flow

### Chat Flow (Student Side)
```
User Types Question
       ↓
chat.js captures input
       ↓
POST /api/chat
       ↓
server.js receives request
       ↓
Save to database (user message)
       ↓
vectorStore.search(question)
       ↓
Retrieve relevant document chunks
       ↓
Build context from documents
       ↓
OpenAI API call (GPT-3.5-turbo)
       ↓
Generate response with context
       ↓
Check for hallucination
       ↓
Save to database (AI response)
       ↓
Return JSON response
       ↓
chat.js displays message
       ↓
User sees answer
```

### Admin Upload Flow
```
Admin Selects File
       ↓
admin.js creates FormData
       ↓
POST /api/admin/upload (multipart)
       ↓
Multer receives file
       ↓
Save to uploads/ folder
       ↓
documentProcessor.processDocument()
       ↓
Extract text (PDF/TXT)
       ↓
Clean and normalize text
       ↓
Save to database (documents table)
       ↓
vectorStore.addDocument()
       ↓
Chunk text into segments
       ↓
Index for semantic search
       ↓
Return success response
       ↓
admin.js updates UI
       ↓
Document ready for AI queries
```

---

## 🎯 Technology Stack Breakdown

### Backend Technologies
```
Node.js (Runtime)
    └── Express.js (Web Framework)
        ├── Middleware
        │   ├── CORS (Cross-origin support)
        │   ├── Body-parser (JSON parsing)
        │   └── Multer (File uploads)
        │
        ├── Dependencies
        │   ├── openai (AI API client)
        │   ├── sqlite3 (Database)
        │   ├── pdf-parse (PDF extraction)
        │   ├── uuid (ID generation)
        │   └── dotenv (Environment vars)
        │
        └── Custom Modules
            ├── utils/database.js
            ├── utils/documentProcessor.js
            └── utils/vectorStore.js
```

### Frontend Technologies
```
HTML5 (Structure)
    ├── Semantic markup
    ├── Forms and inputs
    └── Accessibility features

CSS3 (Styling)
    ├── CSS Variables (theming)
    ├── Flexbox (layout)
    ├── Grid (responsive)
    ├── Animations (smooth UX)
    └── Media queries (mobile)

JavaScript (ES6+)
    ├── Fetch API (HTTP requests)
    ├── LocalStorage (theme persist)
    ├── DOM manipulation
    ├── Event handling
    └── Classes (OOP structure)
```

---

## 📦 Module Dependencies Graph

```
server.js
    ├── Requires: express, cors, multer, dotenv, openai, uuid
    ├── Imports: ./utils/database
    ├── Imports: ./utils/documentProcessor
    └── Imports: ./utils/vectorStore

utils/database.js
    └── Requires: sqlite3, path

utils/documentProcessor.js
    └── Requires: fs/promises, pdf-parse

utils/vectorStore.js
    └── (No external dependencies - pure JS)

public/js/chat.js
    └── Uses: Fetch API, DOM API

public/js/admin.js
    └── Uses: Fetch API, FormData, sessionStorage

public/js/theme.js
    └── Uses: localStorage, DOM API
```

---

## 🗂️ Database Schema

```sql
┌──────────────────────────────────────┐
│         CHAT_HISTORY TABLE           │
├──────────────────────────────────────┤
│ id (TEXT, PRIMARY KEY)               │
│ message (TEXT, NOT NULL)             │
│ sender (TEXT, NOT NULL)              │  ← "user" or "assistant"
│ timestamp (DATETIME, DEFAULT NOW)    │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│          DOCUMENTS TABLE             │
├──────────────────────────────────────┤
│ id (TEXT, PRIMARY KEY)               │
│ filename (TEXT, NOT NULL)            │
│ filepath (TEXT, NOT NULL)            │
│ content (TEXT)                       │  ← Extracted text
│ upload_date (DATETIME, DEFAULT NOW)  │
└──────────────────────────────────────┘
```

---

## 🌐 API Routes Map

```
┌─────────────────────────────────────────────────────────────┐
│                      API ENDPOINTS                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  PUBLIC ROUTES                                              │
│  ├── GET  /                      → index.html              │
│  ├── GET  /admin.html            → admin.html              │
│  ├── GET  /api/health            → Health check            │
│  ├── GET  /api/suggested-questions → Question list         │
│  ├── POST /api/chat               → Send message           │
│  ├── GET  /api/chat/history      → Get history            │
│  └── DELETE /api/chat/history    → Clear history           │
│                                                             │
│  ADMIN ROUTES (Authentication Required)                    │
│  ├── POST /api/admin/login        → Authenticate          │
│  ├── POST /api/admin/upload       → Upload document       │
│  ├── GET  /api/admin/documents    → List documents        │
│  └── DELETE /api/admin/documents/:id → Delete document    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 UI Component Hierarchy

### Main Chat Interface (index.html)
```
<body>
    └── <div class="container">
        ├── <header class="header">
        │   ├── <div class="header-content">
        │   │   ├── <h1> (Title)
        │   │   └── <p> (Subtitle)
        │   └── <button class="theme-toggle">
        │
        ├── <div class="main-content">
        │   ├── <aside class="sidebar">
        │   │   ├── Suggested Questions Section
        │   │   │   └── [Dynamically loaded buttons]
        │   │   └── Chat History Section
        │   │       ├── [Load/Clear buttons]
        │   │       └── [History items list]
        │   │
        │   └── <main class="chat-container">
        │       ├── <div class="chat-messages">
        │       │   ├── [Welcome message]
        │       │   └── [Chat bubbles]
        │       │
        │       └── <div class="chat-input-container">
        │           ├── [Typing indicator]
        │           └── <form>
        │               ├── <input> (Message)
        │               └── <button> (Send)
        │
        └── <footer class="footer">
            └── [Copyright & Links]
```

### Admin Panel (admin.html)
```
<body>
    └── <div class="admin-container">
        ├── <div id="loginScreen">
        │   └── <form>
        │       ├── Username input
        │       ├── Password input
        │       └── Login button
        │
        └── <div id="adminDashboard">
            ├── <header class="admin-header">
            │   ├── Title
            │   └── Logout/Chat buttons
            │
            └── <main class="admin-content">
                ├── Upload Section
                │   └── <form> (File upload)
                │
                ├── Documents List
                │   └── [Document cards]
                │
                ├── Statistics Section
                │   └── [Stat cards]
                │
                └── Instructions Section
                    └── [Help text]
```

---

## 📊 Feature Matrix

| Feature                    | Status | Location                  |
|---------------------------|--------|---------------------------|
| Chat Interface            | ✅     | public/index.html         |
| AI Integration            | ✅     | server.js                 |
| Document Upload           | ✅     | server.js + admin.html    |
| Vector Search             | ✅     | utils/vectorStore.js      |
| PDF Processing            | ✅     | utils/documentProcessor.js|
| Admin Panel               | ✅     | public/admin.html         |
| Theme Toggle              | ✅     | public/js/theme.js        |
| Chat History              | ✅     | utils/database.js         |
| Suggested Questions       | ✅     | server.js + chat.js       |
| Hallucination Prevention  | ✅     | server.js (AI logic)      |
| Mobile Responsive         | ✅     | public/css/*.css          |
| Error Handling            | ✅     | All files                 |
| Documentation             | ✅     | *.md files                |
| Sample Data               | ✅     | sample-data/              |
| Installation Script       | ✅     | install.ps1               |

---

## 🔐 Security Layers

```
┌─────────────────────────────────────────┐
│         SECURITY MEASURES               │
├─────────────────────────────────────────┤
│                                         │
│  Input Validation                       │
│  ├── File type restrictions             │
│  ├── File size limits                   │
│  ├── Message length checks              │
│  └── SQL injection prevention           │
│                                         │
│  Authentication                         │
│  ├── Admin login required               │
│  ├── Session management                 │
│  └── Environment-based credentials      │
│                                         │
│  Data Protection                        │
│  ├── .env file ignored by git          │
│  ├── No sensitive data in errors       │
│  └── Sanitized user inputs              │
│                                         │
│  API Security                           │
│  ├── CORS enabled                       │
│  ├── Rate limiting ready                │
│  └── Error handling throughout          │
│                                         │
└─────────────────────────────────────────┘
```

---

## 📈 Scalability Path

```
Current Architecture (v1.0)
    └── SQLite + Local Files + In-Memory Vector Store
         ↓
    [Good for: Development, Small deployments, Testing]

Production Architecture (Recommended)
    ├── Database: PostgreSQL / MongoDB
    ├── Storage: AWS S3 / Azure Blob
    ├── Vector DB: Pinecone / Weaviate / Chroma
    ├── Caching: Redis
    ├── Load Balancer: nginx / HAProxy
    ├── Process Manager: PM2
    ├── Monitoring: Winston / Morgan + ELK Stack
    └── Authentication: JWT / OAuth 2.0
         ↓
    [Good for: Production, High traffic, Multiple instances]
```

---

## 🎓 Learning Resources

If you want to understand the code better:

1. **Express.js** → server.js
   - Learn: Routing, middleware, request/response

2. **SQLite** → utils/database.js
   - Learn: SQL queries, promises, CRUD operations

3. **File Processing** → utils/documentProcessor.js
   - Learn: Async file I/O, PDF parsing, text processing

4. **Search Algorithms** → utils/vectorStore.js
   - Learn: Vector embeddings, similarity scoring, chunking

5. **Frontend JavaScript** → public/js/
   - Learn: Fetch API, DOM manipulation, event handling

6. **CSS** → public/css/
   - Learn: CSS variables, flexbox, grid, responsive design

---

This visualization should help you understand the complete architecture! 🚀
