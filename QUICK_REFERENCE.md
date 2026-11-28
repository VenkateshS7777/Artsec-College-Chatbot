# College Chat Support - Quick Reference

## 🚀 Quick Start Commands

### Install & Setup
```powershell
# Run installation script
.\install.ps1

# Or manual installation
npm install
mkdir uploads
mkdir database
```

### Start Server
```powershell
# Production mode
npm start

# Development mode (auto-reload)
npm run dev
```

### Access Application
- Chat: http://localhost:5000
- Admin: http://localhost:5000/admin.html

## 🔑 Default Credentials
- Username: `admin`
- Password: `admin123`

## 📝 Quick Configuration

### .env File
```
OPENAI_API_KEY=your_key_here
PORT=5000
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
DB_PATH=./database/chat.db
```

## 🎯 Common Tasks

### Upload Sample Data
1. Login to admin panel
2. Upload `sample-data/college-info.txt`
3. Start chatting!

### Test Questions
- "What courses are offered?"
- "What are the fee details?"
- "How do I apply for admission?"
- "What hostel facilities are available?"
- "Tell me about placements"

### Change Admin Password
1. Edit `.env` file
2. Update `ADMIN_PASSWORD=new_password`
3. Restart server

### Clear Chat History
- Use "Clear All" button in sidebar
- Or DELETE http://localhost:5000/api/chat/history

## 🛠️ Troubleshooting

### Port Already in Use
```powershell
# Change port in .env
PORT=3000
```

### OpenAI API Error
- Check API key in .env
- Verify API credits
- Check internet connection

### Database Error
```powershell
# Delete and recreate
Remove-Item -Recurse database
mkdir database
```

### Upload Not Working
- Check file format (PDF/TXT only)
- Check file size (max 10MB)
- Verify uploads directory exists

## 📦 Project Structure
```
college-chat-support/
├── server.js           # Backend server
├── package.json        # Dependencies
├── .env               # Configuration
├── utils/             # Backend utilities
├── public/            # Frontend files
├── sample-data/       # Example data
├── uploads/           # Uploaded docs
└── database/          # SQLite DB
```

## 🔌 API Endpoints

### Chat
- POST `/api/chat` - Send message
- GET `/api/chat/history` - Get history
- DELETE `/api/chat/history` - Clear history

### Admin
- POST `/api/admin/login` - Login
- POST `/api/admin/upload` - Upload doc
- GET `/api/admin/documents` - List docs
- DELETE `/api/admin/documents/:id` - Delete doc

## 🎨 Customization

### Change Colors
Edit CSS variables in:
- `public/css/style.css`
- `public/css/admin.css`

### Add Questions
Edit `SUGGESTED_QUESTIONS` in `server.js`

### Modify College Info
Replace `sample-data/college-info.txt`

## 📊 Features Checklist

### Student Features
- ✅ AI-powered chat
- ✅ Suggested questions
- ✅ Chat history
- ✅ Dark/Light theme
- ✅ Mobile responsive

### Admin Features
- ✅ Document upload (PDF/TXT)
- ✅ Document management
- ✅ Statistics dashboard
- ✅ Secure login

### AI Features
- ✅ Vector search
- ✅ Document-based answers
- ✅ Hallucination prevention
- ✅ Context-aware responses

## 🚨 Common Errors & Fixes

### Error: "Cannot find module 'express'"
**Fix**: `npm install`

### Error: "EADDRINUSE: address already in use"
**Fix**: Change PORT in .env or kill process using port

### Error: "OpenAI API key not found"
**Fix**: Add OPENAI_API_KEY to .env

### Error: "ENOENT: no such file or directory, open 'database/chat.db'"
**Fix**: `mkdir database` and restart

## 💡 Tips & Best Practices

1. **Always upload documents before testing**
2. **Use specific questions for better results**
3. **Keep documents updated**
4. **Change default admin credentials**
5. **Enable HTTPS in production**
6. **Add rate limiting for API**
7. **Regular backup of database**
8. **Monitor API usage and costs**

## 🔗 Useful Links
- Node.js: https://nodejs.org
- OpenAI API: https://platform.openai.com
- Express Docs: https://expressjs.com

## 📞 Support
For issues, check:
1. README.md (detailed docs)
2. SETUP.md (setup guide)
3. Console logs (error messages)

---
**Happy Chatting! 🎓✨**
