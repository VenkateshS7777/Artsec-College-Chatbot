# Testing Guide - College Chat Support Application

This guide will help you test all features of the application systematically.

## Prerequisites for Testing
- ✅ Server is running (`npm start`)
- ✅ OpenAI API key is configured in `.env`
- ✅ Sample data is uploaded via admin panel

## Test Suite

### 1. Basic Setup Tests

#### Test 1.1: Server Health Check
**Endpoint**: GET http://localhost:5000/api/health
**Expected Result**: `{"status":"ok","message":"Server is running"}`

#### Test 1.2: Static Files
**Test**: Open http://localhost:5000
**Expected Result**: Chat interface loads successfully with theme toggle, input box, and suggested questions

#### Test 1.3: Admin Page Access
**Test**: Open http://localhost:5000/admin.html
**Expected Result**: Login screen appears with username and password fields

---

### 2. Admin Panel Tests

#### Test 2.1: Admin Login - Valid Credentials
**Steps**:
1. Go to http://localhost:5000/admin.html
2. Enter username: `admin`
3. Enter password: `admin123`
4. Click "Login"

**Expected Result**: Dashboard appears with upload section and documents list

#### Test 2.2: Admin Login - Invalid Credentials
**Steps**:
1. Enter wrong username/password
2. Click "Login"

**Expected Result**: Error message "Invalid username or password" appears

#### Test 2.3: Document Upload - Text File
**Steps**:
1. Login to admin panel
2. Click "Choose file"
3. Select `sample-data/college-info.txt`
4. Click "Upload Document"

**Expected Result**: 
- Success message appears
- Document appears in documents list
- Statistics update

#### Test 2.4: Document Upload - Invalid File
**Steps**:
1. Try to upload .jpg, .png, or other non-PDF/TXT file

**Expected Result**: Error message about unsupported file type

#### Test 2.5: Document List View
**Steps**:
1. Check documents section after upload

**Expected Result**: 
- Document name visible
- Upload date/time shown
- Delete button present

#### Test 2.6: Document Delete
**Steps**:
1. Click "Delete" on a document
2. Confirm deletion

**Expected Result**: 
- Confirmation dialog appears
- Document removed from list
- Success message shown
- Statistics update

#### Test 2.7: Admin Logout
**Steps**:
1. Click "Logout" button

**Expected Result**: Redirected to login screen

---

### 3. Chat Interface Tests

#### Test 3.1: Initial Load
**Steps**:
1. Open http://localhost:5000

**Expected Result**: 
- Welcome message displayed
- Suggested questions visible
- Input box ready
- Theme toggle available

#### Test 3.2: Suggested Questions Load
**Steps**:
1. Check sidebar for suggested questions

**Expected Result**: 
- 10 suggested questions appear
- Questions are clickable

#### Test 3.3: Click Suggested Question
**Steps**:
1. Click any suggested question

**Expected Result**: Question appears in input box

#### Test 3.4: Send Chat Message
**Steps**:
1. Type "What courses are offered?"
2. Press Enter or click send

**Expected Result**: 
- User message appears (right side, blue)
- Typing indicator shows
- AI response appears (left side, white)
- Response contains course information

#### Test 3.5: Test AI Responses - Course Information
**Test Message**: "What courses are offered by the college?"

**Expected Response**: Should mention B.Tech, M.Tech, MBA, Diploma programs with specific branches

#### Test 3.6: Test AI Responses - Fee Details
**Test Message**: "What are the fee details for B.Tech?"

**Expected Response**: Should mention $8,000 per year, total $32,000, admission fee, etc.

#### Test 3.7: Test AI Responses - Admission Process
**Test Message**: "How do I apply for admission?"

**Expected Response**: Should mention eligibility, entrance exams (JEE Main), application period, documents required

#### Test 3.8: Test AI Responses - Hostel Information
**Test Message**: "Tell me about hostel facilities"

**Expected Response**: Should mention room types, fees, facilities like Wi-Fi, mess, security, etc.

#### Test 3.9: Test AI Responses - Placement Details
**Test Message**: "What are the placement statistics?"

**Expected Response**: Should mention 85% placement rate, packages, top recruiters like Google, Microsoft, etc.

#### Test 3.10: Test AI Responses - Contact Information
**Test Message**: "What is the contact information?"

**Expected Response**: Should provide phone numbers, email addresses, office hours

#### Test 3.11: Test Hallucination Prevention
**Test Message**: "What is the weather like today?"

**Expected Response**: Should say "I don't have specific information about that in the college documents" or similar

#### Test 3.12: Test Complex Query
**Test Message**: "I'm interested in Computer Science. What's the fee, admission process, and placement record?"

**Expected Response**: Should provide comprehensive answer covering all three aspects

---

### 4. Theme Toggle Tests

#### Test 4.1: Switch to Dark Mode
**Steps**:
1. Click theme toggle button (🌙)

**Expected Result**: 
- Background becomes dark
- Text becomes light
- Icon changes to ☀️
- Theme persists on refresh

#### Test 4.2: Switch to Light Mode
**Steps**:
1. Click theme toggle button again (☀️)

**Expected Result**: 
- Background becomes light
- Text becomes dark
- Icon changes to 🌙

#### Test 4.3: Theme Persistence
**Steps**:
1. Switch theme
2. Refresh page

**Expected Result**: Selected theme is maintained

---

### 5. Chat History Tests

#### Test 5.1: Load History
**Steps**:
1. Have some chat messages
2. Click "Load History" in sidebar

**Expected Result**: 
- Previous messages load
- Messages appear in chat area
- History items shown in sidebar

#### Test 5.2: Clear History
**Steps**:
1. Click "Clear All" button
2. Confirm action

**Expected Result**: 
- Confirmation dialog appears
- All messages cleared
- Welcome message reappears
- Success message shown

---

### 6. Responsive Design Tests

#### Test 6.1: Mobile View (< 640px)
**Steps**:
1. Resize browser to mobile width
2. Test all features

**Expected Result**: 
- Sidebar hidden or stacked
- Messages fit screen
- Input remains accessible
- Buttons are tappable

#### Test 6.2: Tablet View (640px - 968px)
**Expected Result**: Layout adapts appropriately

#### Test 6.3: Desktop View (> 968px)
**Expected Result**: Full layout with sidebar visible

---

### 7. Performance Tests

#### Test 7.1: Multiple Messages
**Steps**:
1. Send 10+ messages quickly

**Expected Result**: 
- All messages process
- No crashes
- Responses remain accurate

#### Test 7.2: Long Messages
**Steps**:
1. Send very long question (500+ characters)

**Expected Result**: 
- Message displays correctly
- AI responds appropriately

#### Test 7.3: Large Document Upload
**Steps**:
1. Upload large PDF (5-10MB)

**Expected Result**: 
- Upload succeeds
- Processing completes
- AI can answer from document

---

### 8. Error Handling Tests

#### Test 8.1: Server Offline
**Steps**:
1. Stop server
2. Try sending message

**Expected Result**: Error message shown to user

#### Test 8.2: Invalid API Key
**Steps**:
1. Use invalid OpenAI key
2. Send message

**Expected Result**: Fallback response provided

#### Test 8.3: Empty Message
**Steps**:
1. Try to send empty message

**Expected Result**: Send button disabled or validation prevents sending

#### Test 8.4: Network Error
**Expected Result**: User-friendly error message

---

### 9. Security Tests

#### Test 9.1: SQL Injection Attempt
**Test Message**: `'; DROP TABLE documents; --`

**Expected Result**: Treated as normal text, no database impact

#### Test 9.2: XSS Attempt
**Test Message**: `<script>alert('XSS')</script>`

**Expected Result**: Rendered as text, not executed

#### Test 9.3: Admin Access Without Login
**Steps**:
1. Try to access admin endpoints without logging in

**Expected Result**: Unauthorized error

---

### 10. Integration Tests

#### Test 10.1: End-to-End Flow
**Steps**:
1. Login to admin
2. Upload document
3. Logout
4. Go to chat
5. Ask question about uploaded content
6. Get accurate answer

**Expected Result**: Complete flow works seamlessly

#### Test 10.2: Multiple Documents
**Steps**:
1. Upload 3-5 different documents
2. Ask questions from each

**Expected Result**: AI pulls information from all documents correctly

---

## Testing Checklist

### Pre-Launch Checklist
- [ ] All API endpoints respond correctly
- [ ] Admin panel fully functional
- [ ] Chat interface working
- [ ] Document upload/delete works
- [ ] AI provides accurate responses
- [ ] Theme toggle works
- [ ] Chat history functions correctly
- [ ] Mobile responsive
- [ ] Error handling works
- [ ] Security measures in place

### Performance Checklist
- [ ] Page loads in < 3 seconds
- [ ] API responses in < 2 seconds
- [ ] No memory leaks
- [ ] Multiple users supported
- [ ] Large documents handled

### User Experience Checklist
- [ ] Interface is intuitive
- [ ] Error messages are helpful
- [ ] Loading states visible
- [ ] Accessibility features work
- [ ] Cross-browser compatible

---

## Automated Testing (Optional)

You can create automated tests using Jest or Mocha:

```javascript
// Example test structure
describe('Chat API', () => {
  test('POST /api/chat should return response', async () => {
    const response = await fetch('http://localhost:5000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Test question' })
    });
    expect(response.status).toBe(200);
  });
});
```

---

## Bug Reporting Template

If you find issues during testing:

```
**Bug Title**: [Brief description]

**Severity**: Critical / High / Medium / Low

**Steps to Reproduce**:
1. Step one
2. Step two
3. Step three

**Expected Result**: [What should happen]

**Actual Result**: [What actually happened]

**Screenshots**: [If applicable]

**Browser/Environment**: [Chrome, Firefox, etc.]

**Additional Notes**: [Any other relevant information]
```

---

## Test Results Template

```
Test Date: [Date]
Tester: [Name]
Version: 1.0.0

| Test ID | Test Name | Status | Notes |
|---------|-----------|--------|-------|
| 1.1 | Server Health | ✅ Pass | - |
| 1.2 | Static Files | ✅ Pass | - |
| 2.1 | Admin Login | ✅ Pass | - |
| ... | ... | ... | ... |

Overall Status: ✅ All tests passed / ⚠️ Some issues / ❌ Major issues

Critical Issues: [None / List issues]
Recommendations: [Any improvements needed]
```

---

**Testing completed! Document all results and issues found.** 🧪✅
