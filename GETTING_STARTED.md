# 🚀 Getting Started Guide
## Your First 15 Minutes with College Chat Support

---

## ⏱️ Timeline: Setup to First Chat

```
Start → 5 min → 10 min → 15 min → Done!
  │        │        │         │
  │        │        │         └─ Chatting with AI
  │        │        └─────────── Upload Sample Data
  │        └──────────────────── Configure API Key
  └───────────────────────────── Install Dependencies
```

---

## 📋 Pre-Flight Checklist

Before you begin, ensure you have:

- [ ] ✅ Node.js installed (v14+)
  - Test: `node --version`
  - Download: https://nodejs.org

- [ ] ✅ npm installed (comes with Node.js)
  - Test: `npm --version`

- [ ] ✅ OpenAI API key (or plan to use local LLM)
  - Get one: https://platform.openai.com/api-keys
  - Alternative: Skip for now, set up Ollama later

- [ ] ✅ Text editor (VS Code recommended)
  - Download: https://code.visualstudio.com

- [ ] ✅ Modern web browser
  - Chrome, Firefox, or Edge

---

## 🎯 Quick Start (5 Minutes)

### Step 1: Install Dependencies (2 minutes)

Open PowerShell in the project folder:

```powershell
# Option A: Use installation script
.\install.ps1

# Option B: Manual installation
npm install
mkdir uploads
mkdir database
```

**Expected output:**
```
✓ Node.js found: v18.x.x
✓ npm found: v9.x.x
✓ Dependencies installed successfully
✓ Created 'uploads' directory
✓ Created 'database' directory
```

---

### Step 2: Configure API Key (1 minute)

Open the `.env` file in your text editor:

```
OPENAI_API_KEY=your_openai_api_key_here  ← Replace this
PORT=5000
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

**Replace** `your_openai_api_key_here` with your actual OpenAI API key.

Example:
```
OPENAI_API_KEY=sk-proj-abc123xyz789...
```

**Don't have an API key yet?**
- Get one at: https://platform.openai.com/api-keys
- Or use local LLM (see Alternative Setup section)

---

### Step 3: Start the Server (1 minute)

```powershell
npm start
```

**Expected output:**
```
🚀 Server running on http://localhost:5000
📱 Chat Interface: http://localhost:5000
👤 Admin Panel: http://localhost:5000/admin.html

📊 Admin Credentials:
   Username: admin
   Password: admin123

⚠️  Remember to change default credentials in production!
```

**Success Indicators:**
- ✅ No error messages
- ✅ Server stays running (doesn't crash)
- ✅ Port number displayed

---

### Step 4: Open the Application (1 minute)

Open your web browser and visit:

**Main Chat Interface:**
```
http://localhost:5000
```

You should see:
- 🎓 Header with "College Chat Support"
- 🌙 Theme toggle button (top right)
- 💡 Suggested questions (left sidebar)
- 🤖 Welcome message in center
- 📝 Chat input at bottom

**Admin Panel:**
```
http://localhost:5000/admin.html
```

You should see:
- 🔐 Login screen
- Username and password fields

---

## 📚 First-Time Setup (10 Minutes)

### Step 5: Upload Sample Data (3 minutes)

1. **Go to Admin Panel**
   - Visit: http://localhost:5000/admin.html

2. **Login**
   - Username: `admin`
   - Password: `admin123`
   - Click "Login"

3. **Upload Sample File**
   - Click "Choose file"
   - Select: `sample-data/college-info.txt`
   - Click "Upload Document"

4. **Wait for Success**
   - Green success message appears
   - Document appears in list
   - Statistics update

**What's happening:**
- File is being uploaded ✓
- Text is being extracted ✓
- Content is being indexed ✓
- AI can now answer from this document ✓

---

### Step 6: Test the Chat (5 minutes)

1. **Go to Chat Interface**
   - Visit: http://localhost:5000
   - Or click "View Chat" in admin panel

2. **Try Suggested Questions**
   - Click on any suggested question
   - Question fills the input box
   - Press Enter or click Send

3. **Ask Your Own Questions**

Try these test questions:

```
👨‍🎓 Student Questions to Test:

1. "What courses are offered by the college?"
   → Should list B.Tech, M.Tech, MBA, Diploma

2. "What are the fee details for B.Tech?"
   → Should mention $8,000 per year

3. "How do I apply for admission?"
   → Should mention eligibility, entrance exams

4. "What hostel facilities are available?"
   → Should mention room types, Wi-Fi, mess

5. "Tell me about placement records"
   → Should mention 85% placement, companies

6. "What is the contact information?"
   → Should provide phone, email, address
```

---

### Step 7: Test Features (2 minutes)

1. **Theme Toggle**
   - Click 🌙 icon (top right)
   - Interface switches to dark mode
   - Icon changes to ☀️
   - Click again to switch back

2. **Chat History**
   - Click "Load History" in sidebar
   - Previous messages reload
   - Click "Clear All" to reset

3. **Mobile View** (optional)
   - Resize browser window
   - Layout should adapt
   - Sidebar hides on small screens

---

## ✅ Verification Checklist

After setup, verify everything works:

### Backend ✓
- [ ] Server starts without errors
- [ ] No crash/restart loops
- [ ] Console shows success messages
- [ ] Port 5000 accessible

### Admin Panel ✓
- [ ] Login page loads
- [ ] Can login with credentials
- [ ] Dashboard appears
- [ ] Can upload files
- [ ] Documents appear in list
- [ ] Can delete documents

### Chat Interface ✓
- [ ] Main page loads
- [ ] Welcome message visible
- [ ] Suggested questions load
- [ ] Can send messages
- [ ] AI responds correctly
- [ ] Messages display properly
- [ ] Input box works

### Features ✓
- [ ] Theme toggle works
- [ ] Chat history functions
- [ ] Responsive on mobile
- [ ] No console errors

---

## 🎨 Visual Tour

### Chat Interface Layout

```
┌─────────────────────────────────────────────────────────┐
│  🎓 College Chat Support              🌙 [Theme]       │ ← Header
├─────────────┬───────────────────────────────────────────┤
│             │  🤖 Welcome to College Chat Support!     │
│ 💡 Questions│                                           │
│             │  I'm here to help with:                  │
│ • Courses   │  • Courses and Programs                  │
│ • Fees      │  • Fees and Financial Aid               │ ← Main
│ • Admission │  • Admission Procedures                  │   Chat
│ • Hostel    │  • Hostel Facilities                     │   Area
│ • Exams     │  • Exam Schedules                        │
│ • Placement │  • Placement Details                     │
│ • Contact   │  • Contact Information                   │
│             │                                           │
│ 📝 History  │                                           │
│ [Load] [Clear]                                          │
├─────────────┴───────────────────────────────────────────┤
│  Type your question here...                  [Send 📤]  │ ← Input
└─────────────────────────────────────────────────────────┘
```

### Admin Panel Layout

```
┌─────────────────────────────────────────────────────────┐
│  📁 Document Management        [View Chat] [Logout]     │ ← Header
├─────────────────────────────────────────────────────────┤
│                                                          │
│  📤 Upload New Document                                 │
│  ┌────────────────────────────────────────┐            │
│  │  📄 Choose file (PDF or TXT)           │            │
│  └────────────────────────────────────────┘            │
│  [Upload Document]                                      │
│                                                          │
│  📚 Uploaded Documents                    [🔄 Refresh]  │ ← Documents
│  ┌────────────────────────────────────────────────┐    │   List
│  │ 📄 college-info.txt                            │    │
│  │ Uploaded: Nov 18, 2025, 10:30 AM               │    │
│  │                                      [🗑️ Delete] │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
│  📊 Statistics                                          │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │ ← Stats
│  │ 📄 Total: 1  │ │ 💬 Active    │ │ 🤖 AI Ready  │   │
│  └──────────────┘ └──────────────┘ └──────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 Common First-Time Tasks

### Task 1: Change Admin Password

1. Open `.env` file
2. Find line: `ADMIN_PASSWORD=admin123`
3. Change to: `ADMIN_PASSWORD=YourSecurePassword123`
4. Save file
5. Restart server

---

### Task 2: Add Your College Information

1. Create/edit a text file with your college info
2. Include sections:
   - About the college
   - Courses offered
   - Fee structure
   - Admission process
   - Facilities
   - Contact info
3. Save as `.txt` file
4. Upload via admin panel

---

### Task 3: Customize Suggested Questions

1. Open `server.js`
2. Find `SUGGESTED_QUESTIONS` array (line ~60)
3. Modify questions:
```javascript
const SUGGESTED_QUESTIONS = [
  "Your custom question 1?",
  "Your custom question 2?",
  // ... add more
];
```
4. Save and restart server

---

### Task 4: Change Theme Colors

1. Open `public/css/style.css`
2. Find `:root` section (top of file)
3. Modify colors:
```css
:root {
    --primary-color: #4a90e2;  /* Change this */
    --secondary-color: #50c878;
    /* ... more colors */
}
```
4. Save and refresh browser

---

## 🚨 Quick Troubleshooting

### Problem: Server won't start

**Check:**
1. Is Node.js installed? `node --version`
2. Are dependencies installed? `npm install`
3. Is port 5000 free? Try changing PORT in .env
4. Is .env file present?

---

### Problem: AI not responding

**Check:**
1. Is OpenAI API key correct in .env?
2. Have you uploaded documents?
3. Check browser console for errors (F12)
4. Check server console for errors

---

### Problem: Can't login to admin

**Check:**
1. Username: exactly `admin`
2. Password: exactly `admin123`
3. Both are case-sensitive
4. Check .env file for correct values

---

### Problem: Documents not uploading

**Check:**
1. File is PDF or TXT?
2. File size under 10MB?
3. `uploads` folder exists?
4. Check browser console for errors

---

## 📚 What to Read Next

After getting started:

1. **README.md** - Complete documentation
2. **QUICK_REFERENCE.md** - Command cheat sheet
3. **TESTING_GUIDE.md** - How to test features
4. **TROUBLESHOOTING.md** - Solve common issues
5. **ARCHITECTURE.md** - Understand the code

---

## 🎓 Learning Path

### Beginner (Week 1)
- ✅ Set up application
- ✅ Upload documents
- ✅ Test basic chat
- ✅ Understand UI layout

### Intermediate (Week 2)
- 📖 Read code comments
- 🎨 Customize colors/text
- 📝 Add custom questions
- 🧪 Test all features

### Advanced (Week 3+)
- 🔧 Modify backend logic
- 📊 Add new features
- 🚀 Deploy to production
- 🔒 Implement security

---

## ✨ Next Steps

Now that you're set up:

1. **Explore Features**
   - Try all suggested questions
   - Test theme toggle
   - Upload different documents
   - Check chat history

2. **Customize**
   - Add your college info
   - Change colors
   - Modify questions
   - Update branding

3. **Test Thoroughly**
   - Ask various questions
   - Test on mobile
   - Try error cases
   - Check performance

4. **Plan Deployment**
   - Review security checklist
   - Choose hosting provider
   - Set up proper database
   - Configure production settings

---

## 🎉 Congratulations!

You've successfully:
- ✅ Installed the application
- ✅ Configured API key
- ✅ Started the server
- ✅ Uploaded sample data
- ✅ Tested the chat
- ✅ Verified features

**You're ready to use and customize the application!** 🚀

---

## 📞 Need Help?

**Quick Resources:**
- 📖 Full docs: README.md
- ❓ Issues: TROUBLESHOOTING.md
- 💡 Tips: QUICK_REFERENCE.md
- 🧪 Testing: TESTING_GUIDE.md

**Remember:** Most issues are simple configuration problems. Check the basics first!

---

**Enjoy building with College Chat Support!** 🎓✨

