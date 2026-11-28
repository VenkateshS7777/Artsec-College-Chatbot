// load environment variables, allowing override of any existing ones
require('dotenv').config({ override: true });
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');

// Import utilities
const Database = require('./utils/database');
const documentProcessor = require('./utils/documentProcessor');
const vectorStore = require('./utils/vectorStore');
const { fetchSheetAsText, faqRows, postAdmissionToSheet, postContactToSheet } = require('./utils/googleSheets');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize database
const dbPath = process.env.DB_PATH || path.join(__dirname, 'database', 'chat.db');
const db = new Database(dbPath);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'text/plain'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and text files are allowed'));
    }
  }
});

// Suggested questions
const SUGGESTED_QUESTIONS = [
  "What courses are offered by the college?",
  "What are the fee details for different programs?",
  "How do I apply for admission?",
  "What are the hostel facilities available?",
  "When are the exams scheduled?",
  "Tell me about placement records",
  "What is the contact information of the college?",
  "What are the eligibility criteria for admission?",
  "Are scholarships available?",
  "What extracurricular activities are offered?"
];

// Auto-seed default college documents if the database is empty
async function seedDefaultDocuments() {
  try {
    const existing = await db.getAllDocuments();
    if (existing.length > 0) {
      console.log(`Database already has ${existing.length} document(s) — skipping seed.`);
      return;
    }

    // ── Google Sheets (real-time) ─────────────────────────────────────────────
    const dbSheetUrl = await db.getConfig('google_sheet_url').catch(() => null);
    const sheetUrl = dbSheetUrl || process.env.GOOGLE_SHEET_CSV_URL;
    if (sheetUrl && sheetUrl.trim() && !sheetUrl.includes('YOUR_')) {
      try {
        console.log('Fetching college data from Google Sheets...');
        const sheetText = await fetchSheetAsText(sheetUrl.trim());
        if (sheetText && sheetText.trim().length > 100) {
          const docId = uuidv4();
          const cleaned = documentProcessor.cleanText(sheetText);
          await db.saveDocument(docId, 'google-sheet-data', sheetUrl, cleaned);
          console.log(`✅ Seeded from Google Sheet (${cleaned.length} chars, ID: ${docId})`);
          return; // Sheet loaded — skip local files
        } else {
          console.warn('Google Sheet returned too little content — falling back to local files.');
        }
      } catch (err) {
        console.warn('Could not fetch Google Sheet:', err.message, '— falling back to local files.');
      }
    }

    // ── Local file fallback ───────────────────────────────────────────────────
    const seedFiles = [
      { filePath: path.join(__dirname, 'collage_info.txt'), name: 'collage_info.txt' }
      // sample-data/college-info.txt removed — it contains placeholder data for a different college
    ];

    for (const seedFile of seedFiles) {
      try {
        const raw = await fs.readFile(seedFile.filePath, 'utf-8');
        if (raw && raw.trim().length > 0) {
          const docId = uuidv4();
          const cleaned = documentProcessor.cleanText(raw);
          await db.saveDocument(docId, seedFile.name, seedFile.filePath, cleaned);
          // Do NOT add to vectorStore here — initializeVectorStore loop will do it
          console.log(`Seeded default document: ${seedFile.name} (ID: ${docId})`);
        }
      } catch (err) {
        console.warn(`Could not seed ${seedFile.name}:`, err.message);
      }
    }
  } catch (error) {
    console.error('Error during document seeding:', error);
  }
}

// Initialize vector store with existing documents on startup
async function initializeVectorStore() {
  try {
    // Seed default college documents if DB is empty
    await seedDefaultDocuments();

    const documents = await db.getAllDocumentContents();
    console.log(`Loading ${documents.length} documents into vector store...`);
    
    for (const doc of documents) {
      if (doc.content) {
        await vectorStore.addDocument(doc.id, doc.content, {
          filename: doc.filename
        });
      }
    }
    
    console.log('Vector store initialized successfully');
    console.log('Stats:', vectorStore.getStats());
  } catch (error) {
    console.error('Error initializing vector store:', error);
  }
}

// Call initialization after a brief delay to ensure DB is ready
setTimeout(() => {
  initializeVectorStore();
}, 1000);

// ============================================
// API Routes
// ============================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Get suggested questions
app.get('/api/suggested-questions', (req, res) => {
  res.json({ questions: SUGGESTED_QUESTIONS });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // ── Small-talk / greeting handler ──────────────────────────────────────
    // Respond naturally to greetings and casual phrases without touching docs
    const trimmed = message.trim().toLowerCase().replace(/[!.?]+$/, '');
    const greetingMap = {
      'hi':           'Hi there! 👋 I\'m the ARTSEC College assistant. How can I help you today? You can ask me about courses, fees, admission, hostel, placements, or contact details.',
      'hello':        'Hello! 😊 Welcome to ARTSEC College support. What would you like to know?',
      'hey':          'Hey! How can I assist you with ARTSEC College today?',
      'good morning': 'Good morning! ☀️ How can I help you with ARTSEC College today?',
      'good afternoon':'Good afternoon! How can I help you with ARTSEC College today?',
      'good evening': 'Good evening! 🌙 How can I help you with ARTSEC College today?',
      'how are you':  'I\'m doing great, thank you! 😊 How can I assist you with ARTSEC College enquiries?',
      'what can you do': 'I can answer questions about ARTSEC College — courses offered, fee structure, admission process, hostel facilities, placement statistics, scholarships, and contact details. What would you like to know?',
      'help':         'Sure! You can ask me about:\n• Courses offered\n• Fee structure\n• Admission process\n• Hostel facilities\n• Placement statistics\n• Scholarships\n• Contact details\n\nWhat would you like to know?',
      'thanks':       'You\'re welcome! 😊 Feel free to ask if you have more questions.',
      'thank you':    'You\'re welcome! Let me know if there\'s anything else I can help with.',
      'bye':          'Goodbye! 👋 Feel free to come back if you have more questions about ARTSEC College.',
      'ok':           'Got it! Is there anything you\'d like to know about ARTSEC College?',
      'okay':         'Got it! Is there anything you\'d like to know about ARTSEC College?',
      'who are you':  'I\'m the ARTSEC College virtual assistant! 🤖 I can answer your questions about courses, fees, admissions, hostel, placements, and more. What would you like to know?',
      'what are you': 'I\'m a chatbot assistant for ARTSEC College of Engineering & Technology. Ask me anything about the college!',
      'who made you': 'I was built to help students and visitors get quick answers about ARTSEC College. What can I help you with?',
      'what is this': 'This is the ARTSEC College chatbot. You can ask me about courses, fees, placements, hostel, contact details, and much more!',
    };
    if (greetingMap[trimmed]) {
      const userMessageId = uuidv4();
      await db.saveChatMessage(userMessageId, message, 'user');
      const greetingReply = greetingMap[trimmed];
      const aiMessageId = uuidv4();
      await db.saveChatMessage(aiMessageId, greetingReply, 'assistant');
      return res.json({ message: greetingReply, hasContext: false, context: '', docs: [] });
    }
    // ───────────────────────────────────────────────────────────────────────

    // Save user message
    const userMessageId = uuidv4();
    await db.saveChatMessage(userMessageId, message, 'user');

    // ── Direct FAQ search — uses raw sheet data, bypasses vector store ────────
    // Searches keyword/intent column + question text for a high-confidence match.
    // Fires before vector search so short/identity queries ("who are you") work.
    const faqHit = directFAQSearch(message);
    if (faqHit && faqHit.topScore >= 0.65) {
      const label   = faqHit.category;
      const bullets = faqHit.answers.map(a => `• ${a}`).join('\n');
      const faqReply = `${label}:\n\n${bullets}`;
      const aiMessageId = uuidv4();
      await db.saveChatMessage(aiMessageId, faqReply, 'assistant');
      return res.json({ message: faqReply, hasContext: true, context: '', docs: [] });
    }
    // ─────────────────────────────────────────────────────────────────────────

    // Fetch recent conversation history for multi-turn context (last 6 exchanges)
    const recentHistory = await db.getChatHistory(12);
    const conversationHistory = recentHistory
      .slice(-6)
      .map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.message
      }));

    // Augment search query with topic-specific section terms so the vectorStore
    // retrieves the right section chunks (e.g. course listings, fee tables)
    const ql = message.toLowerCase();
    let searchQuery = message;

    // ── Follow-up / contextual query — inherit topic from conversation history ──
    // Queries like "tell me more", "elaborate", "what else", "explain that" should
    // re-use the most recent assistant answer as additional search context so the
    // vector store returns the same section rather than a generic fallback.
    const isFollowUp = /^(tell me more|more about|elaborate|explain more|give more|what else|more detail|expand on|go on|continue|yes tell|about that|about this|\bthat\b|\bthis\b|and\??)$/i.test(ql.trim())
      || /^(tell me more|more about|elaborate|explain more|give more details|what else|more details|expand on|continue from)/i.test(ql.trim());
    if (isFollowUp && conversationHistory.length > 0) {
      const lastAssistant = conversationHistory.slice().reverse().find(m => m.role === 'assistant');
      if (lastAssistant) {
        // Strip bullet markers and use first 350 chars of last answer as extra query context
        const extra = lastAssistant.content.replace(/[•\[\]\n•]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 350);
        searchQuery = extra + ' ' + message;
      }
    } else if (/extracurricular|activit|club|fest|cultural|ncc|nss|ieee|sport|gymnasi|hobbies/.test(ql)) {
      searchQuery += ' extracurricular activities student clubs cultural technical NSS NCC sports events annual fest dance music drama IEEE ACM';
    } else if (/course|program|offered|degree|branch|stream|study/.test(ql)) {
      searchQuery += ' undergraduate programs postgraduate B.E. B.Tech M.Tech MBA diploma';
    } else if (/fee|cost|tuition|payment|charge|amount|rupee|lakh/.test(ql)) {
      searchQuery += ' fee structure tuition fee per year Rs total cost';
    } else if (/admission|apply|eligib|entrance|kcet|tnea|tancet|jee|gate|join|enroll|application|workflow|register|portal|how.*join|step.*admi/.test(ql)) {
      if (/\bme\b|mtech|m\.tech|postgrad|\bpg\b|master.*engin/.test(ql)) {
        searchQuery += ' ME MTech postgraduate PG admission GATE TANCET eligibility master engineering apply how to join';
      } else if (/mba|management.*program|business.*admin/.test(ql)) {
        searchQuery += ' MBA admission TANCET MAT CAT CMAT management apply GD PI eligibility';
      } else if (/mca|computer.*applic/.test(ql)) {
        searchQuery += ' MCA admission TANCET computer applications apply eligibility';
      } else if (/lateral|diploma|second.*year|2nd.*year/.test(ql)) {
        searchQuery += ' lateral entry diploma TNEAOL second year direct admission eligibility DOTE';
      } else if (/document|certificate|required|checklist|bring|carry/.test(ql)) {
        searchQuery += ' documents required admission certificates original marksheet TC community Aadhar checklist';
      } else if (/online|portal|form|website|register.*online|apply.*online|url|link/.test(ql)) {
        searchQuery += ' online admission portal application form apply website register workflow steps URL';
      } else if (/quota|management.*quota|nri|govt.*quota|government.*quota/.test(ql)) {
        searchQuery += ' management quota NRI government quota seats admission counselling direct application';
      } else if (/date|schedule|deadline|when|timeline|opening|closing/.test(ql)) {
        searchQuery += ' admission dates schedule important timeline when to apply deadline';
      } else {
        // General admission query — default to UG and full workflow
        searchQuery += ' admission application workflow how to apply UG BE BTech TNEA online portal steps registration fee management quota government quota general process';
      }
    } else if (/hostel|accommodation|room|stay|mess|food/.test(ql)) {
      searchQuery += ' hostel facilities accommodation room boys girls';
    } else if (/exam|schedule|semester|result|grade|assessment/.test(ql)) {
      searchQuery += ' examination schedule semester end exam result grade';
    } else if (/placement|job|recruit|package|salary|lpa|career/.test(ql)) {
      searchQuery += ' placement statistics highest package average salary company';
    } else if (/scholarship|financial|aid|waiver|loan/.test(ql)) {
      searchQuery += ' scholarship merit government financial aid tuition waiver';
    } else if (/contact|address|phone|email|website|location/.test(ql)) {
      searchQuery += ' contact address phone email website Tamil Nadu Chennai Sriperumbudur';
    } else if (/facilit|library|lab|sport|gym|campus/.test(ql)) {
      searchQuery += ' campus facilities library laboratory sports gym';
    }

    // Search for relevant context from documents
    const relevantDocs = await vectorStore.search(searchQuery, 5);
    console.log('Chat query:', message);
    console.log('Relevant docs returned:', relevantDocs.map(d => ({id: d.metadata.documentId, score: d.score})));
    
    // Build context from relevant documents
    let context = '';
    if (relevantDocs.length > 0) {
      context = 'Based on the college documents:\n\n';
      relevantDocs.forEach((doc, index) => {
        context += `[${index + 1}] ${doc.text}\n\n`;
      });
    }

    // Generate AI response (with conversation history for multi-turn support)
    const aiResponse = await generateAIResponse(message, context, relevantDocs.length > 0, conversationHistory);

    // Save AI response
    const aiMessageId = uuidv4();
    await db.saveChatMessage(aiMessageId, aiResponse, 'assistant');

    res.json({
      message: aiResponse,
      hasContext: relevantDocs.length > 0,
      context: context,
      docs: relevantDocs
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      error: 'Failed to process message',
      message: 'Sorry, I encountered an error. Please try again.'
    });
  }
});

// Generate AI response — uses document-based extraction
async function generateAIResponse(userMessage, context, hasContext, conversationHistory = []) {
  const systemPrompt = `You are a helpful college support assistant for ARTSEC College of Engineering & Technology (ARTSEC), Tamil Nadu. Your role is to answer questions about the college based on the provided document context.

IMPORTANT RULES:
1. If the context contains information relevant to the question, answer it clearly and concisely.
2. If the context does NOT contain relevant information, say you don't have that information and suggest contacting the college administration.
3. Do not make up or invent information not present in the context.
4. Be friendly and professional.
5. Keep answers concise but complete.
6. Reference specific details from the context when available.
7. Always refer to the college as ARTSEC College of Engineering & Technology (ARTSEC). Never say SIT, SVCE, Surya, or Tech Valley.

${hasContext ? 'Use the following context to answer the question:' : 'No relevant context found in uploaded documents.'}`;

  const userPrompt = hasContext
    ? `${context}\nQuestion: ${userMessage}\n\nAnswer based on the above context. Format your answer with clear bullet points using the • character for each item, with a blank line separating the title from the list:`
    : `Question: ${userMessage}\n\nNote: No relevant information found in uploaded documents. Politely let the user know and suggest they contact the college administration.`;

  // Build conversation history section so model remembers prior turns
  let convHistorySection = '';
  if (conversationHistory && conversationHistory.length > 0) {
    convHistorySection = '\n\nRecent conversation (use this to understand follow-up questions and maintain context across turns):\n' +
      conversationHistory
        .map(m => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${m.content.slice(0, 400)}`)
        .join('\n') + '\n';
  }

  return buildFallbackResponse(userMessage, context, hasContext, conversationHistory);
}

// ── Direct FAQ search ─────────────────────────────────────────────────────────
// Searches the raw FAQ rows (loaded from Google Sheet) by matching the user query
// against the keyword/intent column AND the question column.
// Returns { answers: string[], category: string, topScore: number } or null.
function directFAQSearch(query) {
  if (!faqRows || faqRows.length === 0) return null;

  // Normalise the query — lowercase, strip trailing punctuation, normalise spaces
  const q = query.toLowerCase().trim().replace(/[?!.]+$/, '').replace(/\s+/g, ' ');
  const qWords = q.split(' ').filter(w => w.length >= 2);
  if (qWords.length === 0) return null;

  const scored = [];

  for (const row of faqRows) {
    if (!row.answer) continue;
    let score = 0;

    // ── 1. Keyword / intent column matching ──────────────────────────────────
    // The sheet keyword cell may hold comma/pipe/underscore-separated phrases
    // e.g. "courses offered, programs, degree programs"  or "who_are_you"
    if (row.keyword) {
      const kwPhrases = row.keyword.toLowerCase()
        .split(/[,|;]+/)
        .map(k => k.trim().replace(/_/g, ' '))  // normalise underscores → spaces
        .filter(k => k.length >= 2);

      for (const kw of kwPhrases) {
        // Exact or substring match scores 1.0
        if (q === kw || q.includes(kw) || kw.includes(q)) {
          score = 1.0;
          break;
        }
        // Partial word-overlap within the keyword phrase
        const kwWords = kw.split(' ').filter(w => w.length >= 2);
        if (kwWords.length > 0) {
          const hits = kwWords.filter(w => q.includes(w)).length;
          score = Math.max(score, hits / kwWords.length);
        }
      }
    }

    // ── 2. Question text matching (bidirectional word overlap) ────────────────
    if (row.question && score < 1.0) {
      const sq = row.question.toLowerCase().replace(/[?!.]/g, '').replace(/\s+/g, ' ');
      const sqWords = sq.split(' ').filter(w => w.length >= 2);

      const qHitsInSq = qWords.filter(w => sq.includes(w)).length;
      const sqHitsInQ = sqWords.filter(w => q.includes(w)).length;

      const overlap1 = qWords.length  > 0 ? qHitsInSq / qWords.length  : 0;
      const overlap2 = sqWords.length > 0 ? sqHitsInQ / sqWords.length : 0;
      score = Math.max(score, Math.max(overlap1, overlap2));
    }

    if (score >= 0.55) scored.push({ score, row });
  }

  if (scored.length === 0) return null;

  scored.sort((a, b) => b.score - a.score);
  const topScore = scored[0].score;

  // Collect matches within a tight score band of the top hit
  const band = topScore >= 0.9 ? 0.05 : 0.15;
  const topMatches = scored.filter(s => s.score >= topScore - band);

  // Deduplicate answers and cap at 10
  const answers = [...new Set(topMatches.map(m => {
    let a = m.row.answer;
    // Strip common FAQ prefixes
    a = a.replace(/^(yes[,.]\s*|no[,.]\s*|answer:\s*)/i, '');
    return a.trim();
  }).filter(a => a.length > 2))].slice(0, 10);

  if (answers.length === 0) return null;

  return { answers, category: scored[0].row.category || 'College Information', topScore };
}
// ─────────────────────────────────────────────────────────────────────────────

// Build a clean, formatted answer from document context when OpenAI is unavailable
function buildFallbackResponse(userMessage, context, hasContext, conversationHistory = []) {
  if (!hasContext || !context) {
    return "I don't have specific information about that in the college documents. Please contact the college administration directly or upload relevant documents through the admin panel.";
  }

  // Strip context labels and merge all chunk text
  const rawText = context
    .replace(/Based on the college documents:\n\n/, '')
    .replace(/\[\d+\]\s*/g, '');

  // Detect topic from user query
  const q = userMessage.toLowerCase();

  // For follow-up queries, try to inherit topic from last assistant answer
  const followUpQ = /^(tell me more|more about|elaborate|explain more|give more|what else|more detail|expand on|go on|continue|about that|about this|\bthat\b|\bthis\b)/i.test(userMessage.trim());
  const effectiveQ = (followUpQ && conversationHistory.length > 0)
    ? (() => {
        const last = conversationHistory.slice().reverse().find(m => m.role === 'assistant');
        return last ? (last.content.toLowerCase().slice(0, 300) + ' ' + q) : q;
      })()
    : q;

  let topicLabel, topicKeywords, lineFilter, maxBullets = 10;

  // Base line cleaner: strip sheet metadata prefixes and Answer: labels
  const cleanLine = l => l
    .replace(/^Answer:\s*/i, '')
    .replace(/^A:\s*/, '')          // strip Q&A-style "A: " prefix
    .replace(/^Q:\s*.*/, '')        // drop question lines entirely
    .replace(/^Category:\s*/i, '')
    .replace(/^Yes[,.]\s*/i, '')   // strip FAQ-style "Yes. " / "Yes, " prefix
    .replace(/^No[,.]\s*/i, '')    // strip FAQ-style "No. " / "No, " prefix
    .trim();

  // Global pre-filter: drop sheet structural metadata lines
  const isMetaLine = l =>
    /^(category|keywords?|intent|keyword\s*\/\s*intent|topic|section)\s*:/i.test(l) ||
    /^---/.test(l);

  // Drop lines that are clearly question sentences from the FAQ store
  const isQuestionLine = l => {
    const t = l.trim();
    if (t.endsWith('?')) return true;
    // Common question-sentence openers from sheet FAQ question column
    if (/^(tell me about|what is\b|what are\b|what does\b|how (do|can|does|to)\b|is there\b|are there\b|does \w|do \w|can i\b|can you\b|when is\b|where is\b|list |explain |describe |provide |give me|is \w+ available|are \w+ available)/i.test(t)) return true;
    return false;
  };

  // Very specific single-fact queries — return concise answers only
  if (/^(name of (the )?college|what[' ]?s? (the )?college name|college name|which college|name of (the )?institution)\??$/i.test(userMessage.trim())) {
    topicLabel    = 'College Name';
    topicKeywords = /artsec college|stands for|full form/i;
    lineFilter    = l => !isMetaLine(l) && !isQuestionLine(l) && /artsec college.*engineering|stands for.*applied|full form.*artsec/i.test(l);
    maxBullets    = 2;
  } else if (/name|college name|institution name|what is.*college|which college|tell me about|about the college|describe.*college|artsec|sit\b|svce/.test(effectiveQ)) {
    topicLabel   = 'About the College';
    topicKeywords = /college name|artsec|full form|type of institution|medium|student strength|established|founded|ranking|private|aided|autonomous/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 220;
    maxBullets   = 8;
  } else if (/admission|apply|eligib|qualify|entrance|kcet|tnea|tancet|jee|gate|join|enroll|application|workflow|register|portal|how.*join|step.*admi/.test(effectiveQ)) {
    topicLabel = 'Admission Process at ARTSEC College';
    topicKeywords = /admission|eligib|entrance|apply|kcet|tnea|tancet|jee|gate|cat|marks|percentage|10\+2|puc|quota|counsel|lateral entry|required documents|workflow|portal|registration fee|step|online form/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 250;
    maxBullets   = 12;
  } else if (/extracurricular|\bclub|activit|\bfest\b|cultural|\bncc\b|\bnss\b|\bieee\b|\bacm\b|\bcsi\b|hobbies|student.?life|student.?activit/.test(effectiveQ)) {
    topicLabel = 'Extracurricular Activities and Student Life';
    topicKeywords = /extracurricular|club|activit|event|fest|cultural|technical|ncc|nss|ieee|acm|csi|dance|sport|music|drama|society|rotaract|green club|youth red cross|literary|debate|photography|symposium|hackathon|annual|gymnas/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 220;
    maxBullets   = 12;
  } else if (/course|program|degree|b\.?e|b\.?tech|m\.?tech|mba|diploma|branch|stream|study/.test(effectiveQ)) {
    topicLabel = 'Courses Offered at Our College';
    maxBullets  = 8;
    topicKeywords = /b\.e\.|b\.tech|m\.tech|mba|diploma|undergraduate|postgraduate|lateral entry|\bseats\b|computer science|electronics|mechanical|civil|electrical|information science|management|artificial intelligence/i;
    lineFilter = l =>
      !isMetaLine(l) && !isQuestionLine(l) &&
      !/affiliated|approved by|accredited|naac|aicte|nba|iso [0-9]|ugc|certified institution|recognized under/i.test(l) &&
      !/^dr\.|^prof\.|^mr\.|^ms\.|^faculty|^staff|dea[n]|hod\b/i.test(l) &&
      !/admission requires|through tancet|through tnea|lateral entry|minimum.*%|10\+2|10 \+2|hsc or equiv|counselling|diploma holders|nri quota/i.test(l) &&
      /b\.e\.|b\.tech|m\.tech|mba|m\.e\s|diploma|programme|intake|seats|undergraduate|postgraduate|computer science|electronics|mechanical engineering|civil engineering|electrical|information technology|artificial intelligence|data science|cyber security/i.test(l);
  } else if (/fee|cost|tuition|pay|payment|charge|amount|money|rupee|lakh/.test(effectiveQ)) {
    topicLabel = 'Fee Structure';
    topicKeywords = /tuition fee|annual fee|per year|rs\.|caution deposit|other fees|payment options|fee structure|\$[0-9]/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && /fee|rs\.|per year|\$[0-9]|caution deposit|payment|discount|installment/i.test(l) && l.length < 160;
    maxBullets   = 10;
  } else if (/hostel|accommodation|room|stay|residence|mess|food|meals/.test(effectiveQ)) {
    topicLabel = 'Hostel Facilities';
    topicKeywords = /hostel|room|accommodat|mess|food|meal|boys|girls|warden|curfew|canteen|triple|double|single/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 200;
    maxBullets   = 8;
  } else if (/exam|schedule|calendar|semester|result|grade|marks|assessment|test/.test(effectiveQ)) {
    topicLabel = 'Examination Details';
    topicKeywords = /exam|semester|schedule|result|grade|iat|see|cie|assessment|test|break|begin|re-examination/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 200;
  } else if (/placement|job|recruit|package|salary|lpa|company|career|hire/.test(effectiveQ)) {
    topicLabel = 'Placement Information';
    topicKeywords = /placement|recruit|package|salary|lpa|company|internship|training|placement cell|offer/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 200;
    maxBullets   = 8;
  } else if (/scholarship|financial|aid|waiver|concession|loan|grant/.test(effectiveQ)) {
    topicLabel = 'Scholarships and Financial Aid';
    topicKeywords = /scholarship|waiver|concession|loan|financial|aid|merit|government|sc.st|obc|bursary/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 200;
  } else if (/contact|address|phone|email|website|office|location|reach|number/.test(effectiveQ)) {
    topicLabel = 'Contact Information';
    topicKeywords = /address|phone|\+91|email|website|contact|tamil nadu|chennai|sriperumbudur|kancheepuram|office hours|how to reach/i;
    lineFilter = l =>
      !isMetaLine(l) && !isQuestionLine(l) &&
      !/scholarship|education loan|tuition fee|fee concession|sc.?st|bc.?mbc|fee.*fix|nri quota|lateral entry|counselling session|tancet|tanca|diploma holder/i.test(l) &&
      /phone|email|044-|\+91|@[a-z]|www\.|nh-45|kalavakkam|chengalpattu|km from|located|national highway|office hour|main office|admissions office/i.test(l) &&
      l.length < 250;
  } else if (/facilit|library|\blab\b|sport|\bgym\b|campus|infrastructure|amenity/.test(effectiveQ)) {
    topicLabel = 'Campus Facilities';
    topicKeywords = /facilit|library|lab|sport|gym|auditori|cafeteria|wi.fi|wifi|bus|medical|infrastructure/i;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 200;
  } else {
    topicLabel = 'College Information';
    topicKeywords = null;
    lineFilter   = l => !isMetaLine(l) && !isQuestionLine(l) && l.length < 200;
  }

  // CHUNK-LEVEL approach: find chunks that match the topic keyword, then unpack
  // their individual lines. This ensures list items (e.g. "Computer Science and
  // Engineering") are not dropped just because they lack topic keywords themselves.
  const paragraphs = rawText
    .split(/\n[ \t]*\n/)
    .map(p => p.trim())
    .filter(p => p.length > 10);

  const relevantParagraphs = topicKeywords
    ? paragraphs.filter(p => topicKeywords.test(p))
    : paragraphs;

  const workParagraphs = relevantParagraphs.length > 0 ? relevantParagraphs : paragraphs;

  // ── Precise Q+A match ──────────────────────────────────────────────────────
  // When the user query has ≥2 meaningful words and closely matches a stored
  // question, return only those specific answer(s) — not a broad bullet list.
  {
    const stopW = new Set(['the','and','for','are','was','is','has','can','does',
      'how','what','when','who','why','where','which','that','this','from','with',
      'have','will','been','they','their','not','also','its','any','all','tell',
      'about','give','please','know','want','need','college','artsec','details',
      'information','some','more','like','get','our','your','there']);
    const uqWords = q.replace(/[^a-z0-9\s]/g, '').split(/\s+/)
      .filter(w => w.length >= 3 && !stopW.has(w));
    if (uqWords.length >= 2) {
      const preciseScored = [];
      for (const para of workParagraphs) {
        const pLines = para.split('\n').map(l => l.trim()).filter(l => l.length > 2);
        const qIdx = pLines.findIndex(l => l.endsWith('?'));
        if (qIdx === -1) continue;
        const qLower = pLines[qIdx].toLowerCase().replace(/[^a-z0-9\s]/g, '');
        const aLines = pLines.slice(qIdx + 1)
          .map(l => cleanLine(l))
          .filter(l => l.length > 5 && !l.endsWith('?') && !isMetaLine(l));
        if (aLines.length === 0) continue;
        const hits = uqWords.filter(w => qLower.includes(w)).length;
        const score = hits / uqWords.length;
        if (score >= 0.4) preciseScored.push({ score, aLines });
      }
      if (preciseScored.length > 0) {
        preciseScored.sort((a, b) => b.score - a.score);
        const topScore = preciseScored[0].score;
        const topMatches = preciseScored.filter(s => s.score >= topScore - 0.15);
        const allAnswers = [...new Set(topMatches.flatMap(m => m.aLines))];
        if (allAnswers.length >= 1 && allAnswers.length <= 5) {
          return `${topicLabel}:\n\n${allAnswers.map(a => `\u2022 ${a}`).join('\n')}`;
        }
      }
    }
  }
  // ───────────────────────────────────────────────────────────────────────────

  // Helper: true if line is a visual separator or ALL-CAPS section header
  const isSectionHeader = l => {
    // Pure separator lines (only dashes, equals, spaces)
    if (/^[-=*\s]+$/.test(l)) return true;
    // All-uppercase header (strip separators incl. periods, check remaining is all-caps alpha+digit)
    const stripped = l.replace(/[-:=*.()\s\/]/g, '');
    if (stripped.length > 3 && stripped === stripped.toUpperCase() && /^[A-Z0-9]+$/.test(stripped)) return true;
    // Section-header pattern: starts with ALL-CAPS words, then optional (mixed case note), optional colon
    // e.g. "UNDERGRADUATE PROGRAMS (B.Tech - 4 Years):" — matches; "B.E. in CSE (120 seats)" — does NOT
    if (/^[A-Z][A-Z\s]{4,}\(.*\):?$/.test(l)) return true;
    return false;
  };

  // Extract individual clean lines from the relevant paragraphs, then apply lineFilter
  const seenLines = new Set();
  let candidateLines = workParagraphs
    .flatMap(p => p.split('\n').map(l => cleanLine(l.trim())).filter(l => l.length > 4))
    .filter(l => !isSectionHeader(l))
    .filter(l => !isMetaLine(l))
    .filter(l => !isQuestionLine(l))
    .filter(l => l.length >= 8)
    .filter(l => {
      const key = l.toLowerCase().replace(/\s+/g, ' ');
      if (seenLines.has(key)) return false;
      seenLines.add(key);
      return true;
    });

  // Apply topic-specific line filter; use filtered if it has ANY results,
  // otherwise show all candidate lines (better to show slightly imperfect results than nothing)
  const filtered = candidateLines.filter(lineFilter);
  if (filtered.length > 0) candidateLines = filtered;

  // Format as clean bullet points
  const seenBullets = new Set();
  const bulletPoints = candidateLines
    .slice(0, maxBullets)
    .map(l => l.replace(/^[-\u2022*#+]\s*/, '').replace(/^\d+[.)\s]+/, '').trim())
    .filter(l => l.length > 5)
    .filter(l => !/^[-=*\s]+$/.test(l))
    .filter(l => {
      const key = l.toLowerCase();
      if (seenBullets.has(key)) return false;
      seenBullets.add(key);
      return true;
    })
    .map(l => `\u2022 ${l}`);

  if (bulletPoints.length === 0) {
    return "I don't have specific information about that in the college documents. Please contact the college administration directly.";
  }

  return `${topicLabel}:\n\n${bulletPoints.join('\n')}`;
}

// Get chat history
app.get('/api/chat/history', async (req, res) => {
  try {
    const history = await db.getChatHistory(50);
    res.json({ history });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// Clear chat history
app.delete('/api/chat/history', async (req, res) => {
  try {
    await db.clearChatHistory();
    res.json({ message: 'Chat history cleared' });
  } catch (error) {
    console.error('Error clearing chat history:', error);
    res.status(500).json({ error: 'Failed to clear chat history' });
  }
});

// ============================================
// Admin Routes
// ============================================

// Admin credentials (can be expanded as needed)
const ADMIN_USERS = [
  { username: 'admin', password: 'admin123' },
  { username: 'new', password: 'new' }
];

// Simple admin authentication middleware
function authenticateAdmin(req, res, next) {
  const { username, password } = req.body;
  
  const validAdmin = ADMIN_USERS.some(admin => 
    admin.username === username && admin.password === password
  );
  
  if (validAdmin) {
    next();
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
}

// Admin login
app.post('/api/admin/login', authenticateAdmin, (req, res) => {
  res.json({ message: 'Login successful', token: 'simple-token-' + Date.now() });
});

// Upload document
app.post('/api/admin/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const documentId = uuidv4();
    const filepath = req.file.path;
    const filename = req.file.originalname;

    // Process document to extract text
    const content = await documentProcessor.processDocument(filepath, req.file.mimetype);
    const cleanedContent = documentProcessor.cleanText(content);

    // Save to database
    await db.saveDocument(documentId, filename, filepath, cleanedContent);

    // Add to vector store
    await vectorStore.addDocument(documentId, cleanedContent, { filename });

    console.log(`Document uploaded: ${filename} (ID: ${documentId})`);
    console.log('Vector store stats:', vectorStore.getStats());

    res.json({
      message: 'Document uploaded successfully',
      document: {
        id: documentId,
        filename: filename
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload document', details: error.message });
  }
});

// Get all documents
app.get('/api/admin/documents', async (req, res) => {
  try {
    const documents = await db.getAllDocuments();
    res.json({ documents });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Delete document
app.delete('/api/admin/documents/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Get document info to delete file
    const doc = await db.getDocumentContent(id);
    
    if (doc) {
      // Delete from vector store
      vectorStore.removeDocument(id);
      
      // Delete from database
      await db.deleteDocument(id);
      
      console.log(`Document deleted: ${id}`);
      console.log('Vector store stats:', vectorStore.getStats());
    }

    res.json({ message: 'Document deleted successfully' });

  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// ============================================
// Admission Routes
// ============================================

// Available courses
app.get('/api/admission/courses', (req, res) => {
  res.json({
    ug: [
      'B.E. Computer Science and Engineering (CSE)',
      'B.E. Electronics and Communication Engineering (ECE)',
      'B.E. Mechanical Engineering (ME)',
      'B.E. Civil Engineering (CE)',
      'B.E. Electrical and Electronics Engineering (EEE)',
      'B.Tech Information Technology (IT)',
      'B.E. Artificial Intelligence and Data Science (AIDS)',
      'B.E. Computer Science and Business Systems (CSBS)'
    ],
    pg: [
      'M.E. Computer Science and Engineering',
      'M.E. VLSI Design',
      'M.E. Engineering Design',
      'M.E. Power Electronics and Drives',
      'M.Tech Information Technology'
    ],
    mba_mca: [
      'MBA (Master of Business Administration)',
      'MCA (Master of Computer Applications)'
    ]
  });
});

// Submit admission application
app.post('/api/admission', async (req, res) => {
  try {
    const {
      full_name, email, phone, dob, gender,
      address, city, state, pincode,
      qualification, board_university, year_of_passing, percentage,
      course_applied, payment_reference, payment_status
    } = req.body;

    if (!full_name || !email || !phone || !course_applied || !payment_reference) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRx.test(email)) return res.status(400).json({ error: 'Invalid email address' });
    const phoneRx = /^[6-9]\d{9}$/;
    if (!phoneRx.test(phone.replace(/\s+/g, '')))
      return res.status(400).json({ error: 'Invalid Indian mobile number (10 digits starting 6-9)' });

    const admissionId = uuidv4();
    await db.saveAdmission(admissionId, {
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      dob, gender, address, city, state, pincode,
      qualification, board_university, year_of_passing, percentage,
      course_applied, payment_reference,
      payment_status: payment_status || 'completed'
    });

    console.log(`New admission: ${admissionId} — ${full_name} → ${course_applied}`);

    // Fire-and-forget: push row to Google Sheet (Admissions tab) if script URL is set
    const admScriptUrl = (await db.getConfig('google_admission_script_url').catch(() => null))
      || process.env.GOOGLE_ADMISSION_SCRIPT_URL || '';
    if (admScriptUrl && admScriptUrl.trim() && !admScriptUrl.includes('YOUR_')) {
      postAdmissionToSheet(admScriptUrl.trim(), {
        id: admissionId,
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        dob:              dob              || '',
        gender:           gender           || '',
        address:          address          || '',
        city:             city             || '',
        state:            state            || '',
        pincode:          pincode          || '',
        qualification:    qualification    || '',
        board_university: board_university || '',
        year_of_passing:  year_of_passing  || '',
        percentage:       percentage       || '',
        course_applied,
        payment_reference,
        payment_status: payment_status || 'completed',
        submitted_at: new Date().toISOString()
      }).then(r => console.log('Sheet row appended:', JSON.stringify(r)))
        .catch(e => console.warn('Sheet append failed (non-fatal):', e.message));
    }

    res.json({ message: 'Application submitted successfully', application_id: admissionId, status: 'submitted' });
  } catch (error) {
    console.error('Admission error:', error);
    res.status(500).json({ error: 'Failed to submit admission application' });
  }
});

// Admin: get all contact-us submissions
app.get('/api/admin/contact-submissions', async (req, res) => {
  try {
    const submissions = await db.getContactSubmissions();
    res.json({ submissions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch contact submissions' });
  }
});

// Admin: update contact submission status
app.patch('/api/admin/contact-submissions/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks, resolved_by } = req.body;
    const valid = ['pending', 'in_progress', 'resolved', 'no_response'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    await db.updateContactStatus(id, status, remarks || '', resolved_by || '');
    res.json({ message: 'Status updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update contact status' });
  }
});

// Admin: get all admissions
app.get('/api/admin/admissions', async (req, res) => {
  try {
    const admissions = await db.getAllAdmissions();
    res.json({ admissions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch admissions' });
  }
});

// Admin: update admission status
app.patch('/api/admin/admissions/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;
    const valid = ['submitted', 'under_review', 'approved', 'rejected', 'waitlisted'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    await db.updateAdmissionStatus(id, status, remarks || '');
    res.json({ message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update admission status' });
  }
});

// GET Apps Script code template for admin setup page
app.get('/api/admin/admission-script-template', (req, res) => {
  res.type('text/plain').send(`// ============================================================
// ARTSEC College — Admission Sheet Apps Script
// Paste this code into Google Apps Script (script.google.com)
// then Deploy as Web App (Anyone can access, execute as Me)
// Paste the resulting /exec URL into .env as:
//   GOOGLE_ADMISSION_SCRIPT_URL=<your /exec URL>
// or update it via Admin Panel → Google Sheet → Admission Sheet Setup
// ============================================================

function doPost(e) {
  try {
    var ss    = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Admissions');

    // Create the sheet with a header row if it does not yet exist
    if (!sheet) {
      sheet = ss.insertSheet('Admissions');
      var headers = [
        'Application ID', 'Full Name', 'Email', 'Phone',
        'Date of Birth', 'Gender', 'Address', 'City', 'State', 'Pincode',
        'Qualification', 'Board / University', 'Year of Passing', 'Percentage / CGPA',
        'Course Applied', 'Payment Reference', 'Payment Status',
        'Application Status', 'Submitted At'
      ];
      sheet.appendRow(headers);
      // Style the header row
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#4a90e2')
                 .setFontColor('#ffffff')
                 .setFontWeight('bold')
                 .setHorizontalAlignment('center');
      sheet.setFrozenRows(1);
      // Set column widths for readability
      sheet.setColumnWidth(1, 280);  // Application ID
      sheet.setColumnWidth(2, 160);  // Full Name
      sheet.setColumnWidth(3, 200);  // Email
      sheet.setColumnWidth(4, 130);  // Phone
      sheet.setColumnWidth(15, 300); // Course Applied
      sheet.setColumnWidth(16, 180); // Payment Reference
      sheet.setColumnWidth(19, 180); // Submitted At
    }

    var data = JSON.parse(e.postData.contents);
    var row = [
      data.id            || '',
      data.full_name     || '',
      data.email         || '',
      data.phone         || '',
      data.dob           || '',
      data.gender        || '',
      data.address       || '',
      data.city          || '',
      data.state         || '',
      data.pincode       || '',
      data.qualification || '',
      data.board_university  || '',
      data.year_of_passing   || '',
      data.percentage        || '',
      data.course_applied    || '',
      data.payment_reference || '',
      data.payment_status    || 'completed',
      'Submitted',
      data.submitted_at  || new Date().toISOString()
    ];

    sheet.appendRow(row);

    // Alternate-row shading for readability
    var lastRow = sheet.getLastRow();
    if (lastRow % 2 === 0) {
      sheet.getRange(lastRow, 1, 1, row.length).setBackground('#f0f4ff');
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, row: lastRow }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Allows a manual test run from the Apps Script editor
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'Admission sheet script is live.' }))
    .setMimeType(ContentService.MimeType.JSON);
}
`);
});

// Save admission script URL via admin
app.put('/api/admin/admission-script-config', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !url.includes('script.google.com')) {
      return res.status(400).json({ error: 'Invalid Apps Script URL. Must contain script.google.com' });
    }
    await db.setConfig('google_admission_script_url', url.trim());
    res.json({ message: 'Admission script URL saved successfully' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to save script URL' });
  }
});

// Get current admission script URL
app.get('/api/admin/admission-script-config', async (req, res) => {
  try {
    const url = (await db.getConfig('google_admission_script_url').catch(() => null))
      || process.env.GOOGLE_ADMISSION_SCRIPT_URL || '';
    res.json({ url });
  } catch (e) {
    res.status(500).json({ error: 'Failed to get script URL' });
  }
});

// Get current sheet URL config
app.get('/api/admin/sheet-config', async (req, res) => {
  try {
    const dbUrl = await db.getConfig('google_sheet_url');
    const lastSynced = await db.getConfig('sheet_last_synced');
    const effectiveUrl = dbUrl || process.env.GOOGLE_SHEET_CSV_URL || '';
    const match = effectiveUrl.match(/\/e\/([^\/]+)\/pub/);
    const embedUrl = match
      ? `https://docs.google.com/spreadsheets/d/e/${match[1]}/pubhtml?widget=true&headers=false`
      : '';
    res.json({ url: effectiveUrl, embedUrl, source: dbUrl ? 'database' : 'env', lastSynced: lastSynced || null });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get sheet config' });
  }
});

// Update sheet URL
app.put('/api/admin/sheet-config', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !url.includes('docs.google.com/spreadsheets')) {
      return res.status(400).json({ error: 'Invalid Google Sheets URL' });
    }
    await db.setConfig('google_sheet_url', url.trim());
    res.json({ message: 'Sheet URL updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update sheet URL' });
  }
});

// Force re-sync Google Sheet → vector store
app.post('/api/admin/sheet-sync', async (req, res) => {
  try {
    const dbUrl = await db.getConfig('google_sheet_url');
    const sheetUrl = (dbUrl || process.env.GOOGLE_SHEET_CSV_URL || '').trim();
    if (!sheetUrl || sheetUrl.includes('YOUR_')) {
      return res.status(400).json({ error: 'No Google Sheet URL configured' });
    }
    const sheetText = await fetchSheetAsText(sheetUrl);
    if (!sheetText || sheetText.trim().length < 50) {
      return res.status(400).json({ error: 'Sheet returned insufficient data' });
    }
    // Remove old sheet documents
    const existing = await db.getAllDocuments();
    for (const doc of existing) {
      if (doc.filename === 'google-sheet-data') {
        vectorStore.removeDocument(doc.id);
        await db.deleteDocument(doc.id);
      }
    }
    // Save fresh data
    const docId = uuidv4();
    const cleaned = documentProcessor.cleanText(sheetText);
    await db.saveDocument(docId, 'google-sheet-data', sheetUrl, cleaned);
    await vectorStore.addDocument(docId, cleaned, { filename: 'google-sheet-data' });
    await db.setConfig('sheet_last_synced', new Date().toISOString());
    console.log(`Sheet synced: ${cleaned.length} chars, docId: ${docId}`);
    res.json({ message: 'Google Sheet synced successfully', chars: cleaned.length });
  } catch (error) {
    console.error('Sheet sync error:', error);
    res.status(500).json({ error: 'Failed to sync Google Sheet: ' + error.message });
  }
});

// Force reload local knowledge base (collage_info.txt) into the vector store
// Useful after editing collage_info.txt to apply changes without restarting
app.post('/api/admin/reload-knowledge-base', async (req, res) => {
  try {
    const filePath = path.join(__dirname, 'collage_info.txt');
    const raw = await fs.readFile(filePath, 'utf-8');
    if (!raw || raw.trim().length < 100) {
      return res.status(400).json({ error: 'collage_info.txt is empty or too short' });
    }
    // Remove all existing local-file documents (not Google Sheet data)
    const existing = await db.getAllDocuments();
    for (const doc of existing) {
      if (doc.filename !== 'google-sheet-data') {
        vectorStore.removeDocument(doc.id);
        await db.deleteDocument(doc.id);
      }
    }
    // Save and index fresh content
    const docId = uuidv4();
    const cleaned = documentProcessor.cleanText(raw);
    await db.saveDocument(docId, 'collage_info.txt', filePath, cleaned);
    await vectorStore.addDocument(docId, cleaned, { filename: 'collage_info.txt' });
    console.log(`Knowledge base reloaded: ${cleaned.length} chars, docId: ${docId}`);
    res.json({ message: 'Knowledge base reloaded successfully', chars: cleaned.length });
  } catch (error) {
    console.error('Knowledge base reload error:', error);
    res.status(500).json({ error: 'Failed to reload knowledge base: ' + error.message });
  }
});

// ============================================
// Contact Form
// ============================================

app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required' });
    }
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRx.test(email)) return res.status(400).json({ error: 'Invalid email address' });

    // Generate a unique reference ID: CTX-YYYYMMDD-XXXX
    const msgId = uuidv4();
    const nowDate = new Date();
    const dateStr = nowDate.toISOString().slice(0,10).replace(/-/g,'');
    const refId = `CTX-${dateStr}-${msgId.slice(-4).toUpperCase()}`;

    // Save to contact_submissions table
    await db.saveContactSubmission(msgId, refId, { name, email, phone, subject, message });

    // Keep audit log in chat_history
    const logMsg = `[CONTACT FORM] Ref: ${refId} | Name: ${name} | Email: ${email} | Phone: ${phone || 'N/A'} | Subject: ${subject || 'General'} | Message: ${message}`;
    await db.saveChatMessage(uuidv4(), logMsg, 'contact');
    console.log(`Contact form [${refId}]: ${name} <${email}> — ${subject}`);

    // Fire-and-forget push to contact-us Google Sheet
    const contactScriptUrl = (await db.getConfig('google_contact_script_url').catch(() => null))
      || process.env.GOOGLE_CONTACT_SCRIPT_URL || '';
    if (contactScriptUrl && contactScriptUrl.includes('script.google.com')) {
      postContactToSheet(contactScriptUrl.trim(), {
        name, email, phone: phone || '', subject: subject || 'General', message,
        submitted_at: new Date().toISOString()
      }).catch(err => console.error('Contact sheet push failed:', err.message));
    }

    res.json({ message: 'Message sent successfully. We will get back to you shortly.' });
  } catch (error) {
    console.error('Contact error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// GET Apps Script code template for contact-us sheet
app.get('/api/admin/contact-script-template', (req, res) => {
  res.type('text/plain').send(`// ============================================================
// ARTSEC College — Contact-Us Sheet Apps Script
// Paste this code into Google Apps Script (script.google.com)
// then Deploy as Web App (Anyone can access, execute as Me)
// Paste the resulting /exec URL into .env as:
//   GOOGLE_CONTACT_SCRIPT_URL=<your /exec URL>
// or update it via Admin Panel → Google Sheet → Contact Form Sheet Setup
// ============================================================

function doPost(e) {
  try {
    var ss    = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('contact-us');

    if (!sheet) {
      sheet = ss.insertSheet('contact-us');
      var headers = ['Timestamp', 'Name', 'Email', 'Phone', 'Subject', 'Message', 'Submitted At'];
      sheet.appendRow(headers);
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#27ae60')
                 .setFontColor('#ffffff')
                 .setFontWeight('bold')
                 .setHorizontalAlignment('center');
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 180);  // Timestamp
      sheet.setColumnWidth(2, 160);  // Name
      sheet.setColumnWidth(3, 200);  // Email
      sheet.setColumnWidth(4, 130);  // Phone
      sheet.setColumnWidth(5, 180);  // Subject
      sheet.setColumnWidth(6, 350);  // Message
      sheet.setColumnWidth(7, 180);  // Submitted At
    }

    var data = JSON.parse(e.postData.contents);
    var now  = new Date();
    var row  = [
      now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      data.name        || '',
      data.email       || '',
      data.phone       || '',
      data.subject     || '',
      data.message     || '',
      data.submitted_at || now.toISOString()
    ];

    sheet.appendRow(row);

    var lastRow = sheet.getLastRow();
    if (lastRow % 2 === 0) {
      sheet.getRange(lastRow, 1, 1, row.length).setBackground('#f0fff4');
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true, row: lastRow }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'Contact sheet script is live.' }))
    .setMimeType(ContentService.MimeType.JSON);
}
`);
});

// Save contact script URL via admin
app.put('/api/admin/contact-script-config', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !url.includes('script.google.com')) {
      return res.status(400).json({ error: 'Invalid Apps Script URL. Must contain script.google.com' });
    }
    await db.setConfig('google_contact_script_url', url.trim());
    res.json({ message: 'Contact script URL saved successfully' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to save contact script URL' });
  }
});

// Get current contact script URL
app.get('/api/admin/contact-script-config', async (req, res) => {
  try {
    const url = (await db.getConfig('google_contact_script_url').catch(() => null))
      || process.env.GOOGLE_CONTACT_SCRIPT_URL || '';
    res.json({ url });
  } catch (e) {
    res.status(500).json({ error: 'Failed to get contact script URL' });
  }
});

// ============================================
// Error handling
// ============================================

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// ============================================
// Start server
// ============================================

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 Chat Interface: http://localhost:${PORT}`);
  console.log(`👤 Admin Panel: http://localhost:${PORT}/admin.html`);
  console.log(`\n📊 Admin Credentials:`);
  console.log(`   Option 1: Username: admin | Password: admin123`);
  console.log(`   Option 2: Username: new | Password: new`);
  console.log('\n⚠️  Remember to change default credentials in production!\n');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  db.close();
  process.exit(0);
});
