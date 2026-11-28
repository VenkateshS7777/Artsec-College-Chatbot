# Quick Start Guide - College Chat Support Application

## Prerequisites Check
Before starting, ensure you have:
- ✅ Node.js (v14 or higher) - Check with: `node --version`
- ✅ npm (comes with Node.js) - Check with: `npm --version`
- ✅ OpenAI API key (or any compatible LLM API)

## Installation Steps

### Step 1: Install Dependencies
Open PowerShell in the project directory and run:
```powershell
npm install
```

### Step 2: Configure Environment
1. A `.env` file has been created with default settings
2. **IMPORTANT**: Add your OpenAI API key in the `.env` file
3. Open `.env` and replace `your_openai_api_key_here` with your actual API key

Example:
```
OPENAI_API_KEY=sk-proj-abc123xyz789...
```

### Step 3: Create Required Directories
The application needs these directories (they will be created automatically on first run, but you can create them manually):
```powershell
mkdir uploads
mkdir database
```

### Step 4: Start the Server
```powershell
npm start
```

Or for development mode with auto-reload:
```powershell
npm run dev
```

### Step 5: Access the Application
Once the server is running, open your browser:
- **Chat Interface**: http://localhost:5000
- **Admin Panel**: http://localhost:5000/admin.html

## Default Admin Credentials
```
Username: admin
Password: admin123
```
⚠️ **Change these immediately for production use!**

## First-Time Setup

### Upload Sample Data
1. Go to http://localhost:5000/admin.html
2. Login with admin credentials
3. Upload the sample file: `sample-data/college-info.txt`
4. Wait for processing to complete
5. Go to http://localhost:5000 and start chatting!

## Testing the Application

### Test Questions to Ask:
1. "What courses are offered by the college?"
2. "What are the fee details for B.Tech?"
3. "How do I apply for admission?"
4. "What hostel facilities are available?"
5. "Tell me about placement statistics"
6. "What is the contact information?"

## Troubleshooting

### Issue: Server won't start
**Solution**: 
- Check if port 5000 is available
- Try changing the PORT in `.env` file
- Ensure all dependencies are installed: `npm install`

### Issue: "OpenAI API error"
**Solution**: 
- Verify your API key is correct in `.env`
- Check if you have API credits remaining
- Ensure API key has proper permissions

### Issue: Documents not uploading
**Solution**: 
- Check if `uploads` directory exists and is writable
- Verify file is PDF or TXT format
- File size should be under 10MB

### Issue: AI gives generic responses
**Solution**: 
- Upload documents through admin panel first
- Ensure documents contain relevant information
- Wait a few seconds after upload for indexing

## Using Alternative LLMs

### Option 1: Local LLM (Ollama)
1. Install Ollama from https://ollama.ai
2. Pull a model: `ollama pull llama2`
3. Modify `server.js` to use local endpoint
4. Update the `generateAIResponse` function

### Option 2: Other APIs
You can modify the `generateAIResponse` function in `server.js` to use:
- Anthropic Claude
- Google PaLM
- Cohere
- Local LM Studio
- Any OpenAI-compatible API

## Features Overview

### For Students:
✅ Ask questions about college
✅ Get instant AI-powered answers
✅ View suggested questions
✅ Chat history tracking
✅ Dark/Light mode toggle
✅ Mobile-friendly interface

### For Admins:
✅ Upload PDF/TXT documents
✅ Manage document library
✅ View upload statistics
✅ Delete outdated documents
✅ Secure authentication

## Project Structure
```
college-chat-support/
├── server.js              # Main Express server
├── package.json           # Dependencies
├── .env                   # Configuration (don't commit!)
├── README.md              # Full documentation
├── SETUP.md               # This file
├── utils/
│   ├── database.js        # SQLite database handler
│   ├── documentProcessor.js # PDF/text processing
│   └── vectorStore.js     # Semantic search engine
├── public/
│   ├── index.html         # Chat interface
│   ├── admin.html         # Admin panel
│   ├── css/               # Stylesheets
│   └── js/                # Frontend JavaScript
├── sample-data/           # Example college information
├── uploads/               # Uploaded documents (created on first run)
└── database/              # SQLite database (created on first run)
```

## API Endpoints Reference

### Chat Endpoints
- `POST /api/chat` - Send message, get AI response
- `GET /api/chat/history` - Retrieve chat history
- `DELETE /api/chat/history` - Clear all history
- `GET /api/suggested-questions` - Get question list

### Admin Endpoints
- `POST /api/admin/login` - Admin authentication
- `POST /api/admin/upload` - Upload document
- `GET /api/admin/documents` - List all documents
- `DELETE /api/admin/documents/:id` - Delete document

## Customization Tips

### Change College Name
Edit these files:
1. `public/index.html` - Update footer
2. `sample-data/college-info.txt` - Replace with your college info
3. `README.md` - Update documentation

### Modify Suggested Questions
Edit the `SUGGESTED_QUESTIONS` array in `server.js`

### Adjust Theme Colors
Edit CSS variables in:
- `public/css/style.css` (chat interface)
- `public/css/admin.css` (admin panel)

### Change Admin Credentials
Update `.env` file:
```
ADMIN_USERNAME=your_username
ADMIN_PASSWORD=your_secure_password
```

## Production Deployment

### Before Deploying:
1. ✅ Change admin credentials
2. ✅ Set `NODE_ENV=production` in `.env`
3. ✅ Use environment variables for sensitive data
4. ✅ Set up proper database (PostgreSQL/MongoDB)
5. ✅ Enable HTTPS
6. ✅ Add rate limiting
7. ✅ Implement proper authentication
8. ✅ Set up monitoring and logging

### Deployment Options:
- **Heroku**: Easy deployment with Heroku CLI
- **AWS**: EC2 + RDS for scalability
- **DigitalOcean**: App Platform or Droplet
- **Vercel**: Serverless deployment
- **Railway**: Simple container deployment

## Getting Help

### Common Issues:
1. Check the README.md for detailed documentation
2. Ensure all prerequisites are installed
3. Verify environment variables are set correctly
4. Check console logs for error messages

### Need Support?
- Review code comments in `server.js`
- Check troubleshooting section in README.md
- Verify API key and configuration

## Next Steps

1. ✅ Install dependencies
2. ✅ Add OpenAI API key
3. ✅ Start the server
4. ✅ Upload sample data
5. ✅ Test the chat
6. ✅ Customize for your college
7. ✅ Deploy to production

---

**You're all set! Enjoy your AI-powered college chat support system! 🎓🤖**
