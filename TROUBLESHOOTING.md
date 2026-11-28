# Troubleshooting & FAQ

Complete guide to solving common issues and answering frequently asked questions.

---

## 🚨 Installation Issues

### Issue: "npm install" fails

**Symptoms:**
```
npm ERR! code ENOENT
npm ERR! syscall open
```

**Solutions:**
1. **Check Node.js installation**
   ```powershell
   node --version
   npm --version
   ```
   Should show v14+ for Node.js

2. **Clear npm cache**
   ```powershell
   npm cache clean --force
   npm install
   ```

3. **Delete node_modules and reinstall**
   ```powershell
   Remove-Item -Recurse -Force node_modules
   Remove-Item package-lock.json
   npm install
   ```

4. **Check network/proxy**
   - Disable VPN temporarily
   - Check firewall settings
   - Try different network

---

### Issue: "Cannot find module 'express'"

**Cause:** Dependencies not installed

**Solution:**
```powershell
npm install
```

If still failing:
```powershell
npm install express cors dotenv multer pdf-parse openai sqlite3 uuid body-parser
```

---

### Issue: PowerShell script execution disabled

**Symptom:**
```
.\install.ps1 : File cannot be loaded because running scripts is disabled
```

**Solution:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\install.ps1
```

---

## 🔧 Server Issues

### Issue: "Port 5000 already in use"

**Symptoms:**
```
Error: listen EADDRINUSE: address already in use :::5000
```

**Solution 1: Change port**
Edit `.env` file:
```
PORT=3000
```

**Solution 2: Kill process using port 5000**
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill process (replace PID with actual number)
taskkill /PID <PID> /F
```

---

### Issue: Server starts but crashes immediately

**Possible Causes & Solutions:**

1. **Missing .env file**
   ```powershell
   # Copy from example
   Copy-Item .env.example .env
   # Then add your OpenAI API key
   ```

2. **Invalid OpenAI API key**
   - Check key in `.env` file
   - Verify key is active at https://platform.openai.com

3. **Missing directories**
   ```powershell
   mkdir uploads
   mkdir database
   ```

4. **Database corruption**
   ```powershell
   Remove-Item -Recurse database
   mkdir database
   # Restart server
   ```

---

### Issue: "Cannot create database/chat.db"

**Cause:** Permissions or missing directory

**Solution:**
```powershell
# Create directory with proper permissions
mkdir database
# Or on Windows:
New-Item -ItemType Directory -Path "database" -Force
```

---

## 🤖 AI & API Issues

### Issue: "OpenAI API key not found"

**Solution:**
1. Create/edit `.env` file in project root
2. Add line: `OPENAI_API_KEY=sk-your-key-here`
3. Restart server

**Get API Key:**
1. Go to https://platform.openai.com/api-keys
2. Create new secret key
3. Copy and paste into `.env`

---

### Issue: "Insufficient quota" or "Rate limit exceeded"

**Cause:** OpenAI API limits reached

**Solutions:**
1. **Check API usage:** https://platform.openai.com/usage
2. **Add credits:** https://platform.openai.com/account/billing
3. **Use different API key**
4. **Implement rate limiting** (add delays between requests)

---

### Issue: AI gives generic/wrong answers

**Possible Causes:**

1. **No documents uploaded**
   - Solution: Upload documents via admin panel

2. **Documents not processed yet**
   - Solution: Wait 5-10 seconds after upload

3. **Documents don't contain relevant info**
   - Solution: Upload better documents

4. **Query too vague**
   - Solution: Ask specific questions

**Testing:**
```
Good: "What is the B.Tech tuition fee per year?"
Bad: "Tell me about fees"
```

---

### Issue: "I don't have information on that" for valid questions

**Causes:**
1. **Vector search not finding relevant content**
   - Keywords might not match document
   - Try rephrasing question

2. **Document chunks too large/small**
   - Modify `chunkSize` in vectorStore.js

3. **Similarity threshold too high**
   - Check scoring logic in vectorStore.js

---

## 📁 File Upload Issues

### Issue: "File upload failed"

**Check:**

1. **File type**
   - Only PDF and TXT supported
   - MIME types: `application/pdf`, `text/plain`

2. **File size**
   - Max 10MB by default
   - Change in server.js: `limits: { fileSize: 10 * 1024 * 1024 }`

3. **Upload directory**
   ```powershell
   # Check if exists
   Test-Path uploads
   # Create if missing
   mkdir uploads
   ```

4. **File permissions**
   - Ensure folder is writable
   - Run as administrator if needed

---

### Issue: PDF upload succeeds but AI doesn't use content

**Causes & Solutions:**

1. **PDF is scanned image (no text)**
   - Solution: Use OCR tool first or use text-based PDFs

2. **PDF is password-protected**
   - Solution: Unlock PDF before upload

3. **PDF has encoding issues**
   - Solution: Re-save PDF with standard encoding

4. **Content didn't index**
   - Check server console for errors
   - Check database: should have content column filled

---

### Issue: "Error processing document"

**Troubleshooting:**
```powershell
# Check server logs for specific error
npm start

# Common fixes:
1. Reinstall pdf-parse:
   npm uninstall pdf-parse
   npm install pdf-parse

2. Check file isn't corrupted:
   # Try opening in PDF reader first

3. Convert to text if PDF fails:
   # Extract text manually and upload as .txt
```

---

## 🎨 Frontend Issues

### Issue: Page loads but shows blank screen

**Solutions:**

1. **Check browser console** (F12)
   - Look for JavaScript errors
   - Check network tab for failed requests

2. **Verify server is running**
   ```powershell
   # Should see: "Server running on http://localhost:5000"
   ```

3. **Clear browser cache**
   - Ctrl + Shift + Del
   - Clear cached images and files

4. **Check API URL in JavaScript**
   - Open `public/js/chat.js`
   - Verify: `apiUrl = 'http://localhost:5000/api'`

---

### Issue: Theme toggle not working

**Solutions:**

1. **Check localStorage**
   - Open browser DevTools (F12)
   - Application → Storage → Local Storage
   - Should see `theme` key

2. **Clear localStorage**
   ```javascript
   // In browser console
   localStorage.clear();
   location.reload();
   ```

3. **Check theme.js loaded**
   - View page source
   - Verify `<script src="js/theme.js"></script>` present

---

### Issue: Suggested questions not loading

**Causes:**

1. **API endpoint not responding**
   - Test: http://localhost:5000/api/suggested-questions
   - Should return JSON with questions array

2. **CORS issue**
   - Check if CORS is enabled in server.js
   - Verify: `app.use(cors());`

3. **JavaScript error**
   - Check browser console for errors

---

### Issue: Chat messages not sending

**Troubleshooting Steps:**

1. **Check network tab in DevTools**
   - See if POST request to `/api/chat` is made
   - Check response status

2. **Verify input validation**
   - Empty messages shouldn't send
   - Try typing a message first

3. **Check server logs**
   - Look for errors in terminal

4. **Test API directly**
   ```powershell
   # Using curl or Postman
   curl -X POST http://localhost:5000/api/chat `
     -H "Content-Type: application/json" `
     -d '{"message":"test"}'
   ```

---

## 🔐 Admin Panel Issues

### Issue: Can't login to admin panel

**Solutions:**

1. **Check credentials in .env**
   ```
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=admin123
   ```

2. **Case sensitive**
   - Username and password are case-sensitive
   - Default: exactly `admin` and `admin123`

3. **Clear browser session**
   ```javascript
   // In browser console
   sessionStorage.clear();
   location.reload();
   ```

4. **Test login endpoint**
   ```powershell
   curl -X POST http://localhost:5000/api/admin/login `
     -H "Content-Type: application/json" `
     -d '{"username":"admin","password":"admin123"}'
   ```

---

### Issue: Documents list not loading

**Solutions:**

1. **Check if logged in**
   - Try logging out and in again

2. **Check database**
   ```powershell
   # Verify database file exists
   Test-Path database\chat.db
   ```

3. **Check API response**
   - Open DevTools Network tab
   - Look for `/api/admin/documents` request
   - Check response

4. **Database corruption**
   ```powershell
   # Backup and recreate
   Copy-Item database\chat.db database\chat.db.backup
   Remove-Item database\chat.db
   # Restart server
   ```

---

## 🌐 Browser-Specific Issues

### Chrome Issues

**Issue: CORS errors**
```
Access to fetch at 'http://localhost:5000' blocked by CORS policy
```

**Solution:**
- Check server.js has `app.use(cors())`
- Restart server
- Clear browser cache

---

### Firefox Issues

**Issue: LocalStorage not persisting**

**Solution:**
- Check Settings → Privacy → History
- Set to "Remember history"
- Ensure cookies enabled

---

### Safari Issues

**Issue: Fetch API not working**

**Solution:**
- Update to latest Safari version
- Check console for specific errors
- Use Chrome/Firefox for development

---

## 📱 Mobile Issues

### Issue: Layout broken on mobile

**Solutions:**

1. **Check responsive breakpoints**
   - Verify CSS media queries in style.css
   - Breakpoints: 640px, 968px

2. **Force mobile view**
   - Open DevTools (F12)
   - Toggle device toolbar
   - Test various screen sizes

3. **Zoom issues**
   - Check viewport meta tag in HTML:
   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1.0">
   ```

---

### Issue: Sidebar not hiding on mobile

**Solution:**
- Check CSS in style.css:
```css
@media (max-width: 968px) {
    .sidebar {
        display: none;
    }
}
```

---

## 🐛 Common Errors & Fixes

### Error: "Cannot read property 'message' of undefined"

**Location:** server.js, POST /api/chat

**Cause:** Request body not parsed

**Solution:** Verify middleware:
```javascript
app.use(express.json());
```

---

### Error: "SQLITE_CANTOPEN: unable to open database file"

**Cause:** Database path incorrect or no write permissions

**Solutions:**
1. Check DB_PATH in .env
2. Create database folder
3. Check folder permissions

---

### Error: "multer unexpected field"

**Cause:** Form field name mismatch

**Solution:** Check field name matches:
- HTML: `<input name="document">`
- Server: `upload.single('document')`

---

### Error: "OpenAI API error 401"

**Cause:** Invalid API key

**Solutions:**
1. Verify key in .env
2. Check key hasn't expired
3. Ensure key has proper permissions

---

### Error: "TypeError: Cannot read property 'split' of null"

**Cause:** Trying to process empty/null content

**Solution:** Add null checks:
```javascript
if (!content || content.trim().length === 0) {
    throw new Error('No content to process');
}
```

---

## ❓ Frequently Asked Questions

### Q: Do I need to pay for OpenAI API?

**A:** Yes, OpenAI API is paid. New users get $5 free credits. Pricing:
- GPT-3.5-turbo: $0.002 per 1K tokens (very cheap)
- GPT-4: $0.03 per 1K tokens (more expensive)

Alternatives:
- Use local LLM (Ollama, LM Studio)
- Use other APIs (Anthropic, Cohere)

---

### Q: Can I use this without OpenAI?

**A:** Yes! Modify `generateAIResponse` function in server.js to use:
- Local Ollama
- LM Studio
- Any OpenAI-compatible API

Example for Ollama:
```javascript
const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({
        model: 'llama2',
        prompt: userMessage
    })
});
```

---

### Q: How accurate are the AI responses?

**A:** Accuracy depends on:
1. Quality of uploaded documents
2. Relevance of content
3. Specificity of questions
4. AI model used (GPT-3.5 vs GPT-4)

Tips for better accuracy:
- Upload comprehensive documents
- Ask specific questions
- Keep documents updated

---

### Q: Can I deploy this to production?

**A:** Yes, but consider:

**Must Do:**
1. Change admin credentials
2. Use production database (PostgreSQL)
3. Add proper authentication (JWT)
4. Enable HTTPS
5. Add rate limiting
6. Set up monitoring
7. Use environment variables
8. Add input sanitization

**Recommended:**
- Use vector database (Pinecone, Weaviate)
- Add caching (Redis)
- Use CDN for static files
- Set up CI/CD
- Add logging
- Implement backup strategy

---

### Q: How much does it cost to run?

**Costs:**
- OpenAI API: ~$0.002 per query (GPT-3.5)
- Hosting: $5-50/month (depends on provider)
- Domain: $10-15/year
- Total: ~$10-60/month for small usage

**Free Options:**
- Heroku free tier (limited)
- Railway free tier
- Local LLM (Ollama) - free

---

### Q: Can I add more features?

**A:** Absolutely! Ideas:
- User authentication
- Multi-language support
- Voice input/output
- Image upload
- Export chat history
- Analytics dashboard
- Email notifications
- Feedback system
- Rating system
- Search history

All code is modular and easy to extend.

---

### Q: How do I customize for my college?

**Steps:**
1. Replace `sample-data/college-info.txt`
2. Update college name in footer
3. Change colors in CSS
4. Modify suggested questions
5. Upload your documents
6. Test thoroughly

---

### Q: Is this production-ready?

**A:** For production, you need:
- ✅ Basic functionality (ready)
- ⚠️ Security hardening (needs work)
- ⚠️ Scalability (needs upgrade)
- ⚠️ Monitoring (needs setup)
- ⚠️ Testing (basic tests needed)

**Good for:**
- Development ✅
- Internal use ✅
- Small deployments ✅
- Testing/POC ✅

**Needs work for:**
- Public facing ⚠️
- High traffic ⚠️
- Enterprise use ⚠️

---

### Q: How do I backup data?

**Backup Strategy:**

1. **Database**
   ```powershell
   # Copy database file
   Copy-Item database\chat.db backups\chat-$(Get-Date -Format 'yyyyMMdd').db
   ```

2. **Uploaded files**
   ```powershell
   # Copy uploads folder
   Copy-Item -Recurse uploads backups\uploads-$(Get-Date -Format 'yyyyMMdd')
   ```

3. **Automate with scheduled task:**
   ```powershell
   # Create backup script
   # Schedule with Task Scheduler (Windows)
   ```

---

### Q: Can multiple users chat simultaneously?

**A:** Yes, the server handles multiple concurrent connections. However:
- Chat history is shared (not per-user)
- No user-specific sessions
- For multi-user: add authentication and user sessions

---

### Q: How do I update to newer version?

**Steps:**
1. Backup database and uploads
2. Pull new code
3. Run `npm install` (updates dependencies)
4. Check for breaking changes
5. Restart server

---

### Q: What browsers are supported?

**Supported:**
- ✅ Chrome (recommended)
- ✅ Firefox
- ✅ Edge
- ✅ Safari (latest)
- ✅ Mobile browsers

**Minimum versions:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

---

### Q: How do I contribute or report bugs?

**Steps:**
1. Document the bug (use template in TESTING_GUIDE.md)
2. Check if already reported
3. Include:
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots/logs
   - Environment details

---

### Q: Can I sell/use this commercially?

**A:** Check the license (MIT by default). Generally:
- ✅ Use for commercial projects
- ✅ Modify as needed
- ✅ Distribute
- ⚠️ Provide attribution
- ⚠️ Check OpenAI's terms of service
- ⚠️ Ensure data privacy compliance

---

### Q: How do I get help if stuck?

**Resources:**
1. Read documentation (README.md, SETUP.md)
2. Check this troubleshooting guide
3. Review code comments
4. Test with sample data
5. Check server logs
6. Use browser DevTools

---

## 📞 Still Having Issues?

If you've tried everything and still stuck:

1. **Check all documentation:**
   - README.md
   - SETUP.md
   - QUICK_REFERENCE.md
   - This file

2. **Verify basics:**
   - Node.js installed?
   - Dependencies installed?
   - OpenAI key configured?
   - Server running?

3. **Look at logs:**
   - Server console output
   - Browser console (F12)
   - Network tab in DevTools

4. **Start fresh:**
   ```powershell
   # Delete everything except source code
   Remove-Item -Recurse node_modules, uploads, database
   # Reinstall
   npm install
   mkdir uploads, database
   # Restart
   npm start
   ```

---

**Remember: Most issues are simple configuration problems. Check the basics first!** 🔧✅

