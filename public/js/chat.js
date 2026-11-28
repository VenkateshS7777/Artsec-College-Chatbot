// Chat Application
class ChatApp {
    constructor() {
        this.apiUrl = 'http://localhost:5000/api';
        this.chatMessages = document.getElementById('chatMessages');
        this.messageInput = document.getElementById('messageInput');
        this.chatForm = document.getElementById('chatForm');
        this.typingIndicator = document.getElementById('typingIndicator');
        this.sendButton = document.getElementById('sendButton');
        
        this.init();
    }

    init() {
        // Set up event listeners
        this.chatForm.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Load suggested questions
        this.loadSuggestedQuestions();
        
        // Set up history buttons
        document.getElementById('loadHistory')?.addEventListener('click', () => this.loadHistory());
        document.getElementById('clearHistory')?.addEventListener('click', () => this.clearHistory());
        
        // Auto-focus input
        this.messageInput.focus();
    }

    async loadSuggestedQuestions() {
        try {
            const response = await fetch(`${this.apiUrl}/suggested-questions`);
            const data = await response.json();
            
            const container = document.getElementById('suggestedQuestions');
            container.innerHTML = '';
            
            data.questions.forEach(question => {
                const btn = document.createElement('button');
                btn.className = 'question-btn';
                btn.textContent = question;
                btn.addEventListener('click', () => {
                    this.messageInput.value = question;
                    this.messageInput.focus();
                });
                container.appendChild(btn);
            });
        } catch (error) {
            console.error('Error loading suggested questions:', error);
            document.getElementById('suggestedQuestions').innerHTML = 
                '<p class="error">Failed to load questions</p>';
        }
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        const message = this.messageInput.value.trim();
        if (!message) return;
        
        // Disable input while processing
        this.setInputState(false);
        
        // Add user message to chat
        this.addMessage(message, 'user');
        
        // Clear input
        this.messageInput.value = '';
        
        // Show typing indicator
        this.typingIndicator.style.display = 'flex';
        
        try {
            const response = await fetch(`${this.apiUrl}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message })
            });
            
            if (!response.ok) {
                throw new Error('Failed to get response');
            }
            
            const data = await response.json();
            
            // Hide typing indicator
            this.typingIndicator.style.display = 'none';
            
            // Add AI response to chat
            this.addMessage(data.message, 'assistant');
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.typingIndicator.style.display = 'none';
            this.addMessage(
                'Sorry, I encountered an error. Please try again or check your connection.',
                'assistant'
            );
        } finally {
            this.setInputState(true);
            this.messageInput.focus();
        }
    }

    addMessage(text, sender) {
        // Remove welcome message if it exists
        const welcomeMsg = this.chatMessages.querySelector('.welcome-message');
        if (welcomeMsg) {
            welcomeMsg.remove();
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        const bubbleDiv = document.createElement('div');
        bubbleDiv.className = 'message-bubble';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.innerHTML = this.formatMessage(text);
        
        const timeDiv = document.createElement('div');
        timeDiv.className = 'message-time';
        timeDiv.textContent = this.formatTime(new Date());
        
        bubbleDiv.appendChild(contentDiv);
        bubbleDiv.appendChild(timeDiv);
        messageDiv.appendChild(bubbleDiv);
        
        this.chatMessages.appendChild(messageDiv);
        
        // Scroll to bottom
        this.scrollToBottom();
    }

    // Convert plain text / markdown to safe HTML for display
    formatMessage(text) {
        // 1. Escape HTML special chars to prevent XSS
        let html = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // 2. Convert markdown bold (**text**) and italic (*text*)
        html = html
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>');

        // 3. Convert markdown headers (## Header) to bold lines
        html = html.replace(/^#{1,3}\s+(.+)$/gm, '<strong>$1</strong>');

        // 4. Convert markdown bullet lines (- item or * item) to • bullets
        html = html.replace(/^[ \t]*[-*]\s+(.+)$/gm, '&bull; $1');

        // 5. Convert newlines to <br> for line-break rendering
        html = html.replace(/\n/g, '<br>');

        return html;
    }

    async loadHistory() {
        try {
            const response = await fetch(`${this.apiUrl}/chat/history`);
            const data = await response.json();
            
            const historyList = document.getElementById('historyList');
            historyList.innerHTML = '';
            
            if (data.history.length === 0) {
                historyList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 1rem;">No history yet</p>';
                return;
            }
            
            // Clear current chat and show history
            this.chatMessages.innerHTML = '';
            
            data.history.forEach(msg => {
                this.addMessage(msg.message, msg.sender);
                
                // Also add to sidebar
                const historyItem = document.createElement('div');
                historyItem.className = 'history-item';
                historyItem.textContent = msg.message.substring(0, 50) + (msg.message.length > 50 ? '...' : '');
                historyItem.title = msg.message;
                historyList.appendChild(historyItem);
            });
            
        } catch (error) {
            console.error('Error loading history:', error);
            alert('Failed to load chat history');
        }
    }

    async clearHistory() {
        if (!confirm('Are you sure you want to clear all chat history?')) {
            return;
        }
        
        try {
            const response = await fetch(`${this.apiUrl}/chat/history`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                // Clear chat display
                this.chatMessages.innerHTML = `
                    <div class="welcome-message">
                        <div class="welcome-icon">🤖</div>
                        <h2>Welcome to College Chat Support!</h2>
                        <p>Chat history has been cleared. Ask me anything!</p>
                    </div>
                `;
                
                // Clear history sidebar
                document.getElementById('historyList').innerHTML = '';
                
                alert('Chat history cleared successfully');
            }
        } catch (error) {
            console.error('Error clearing history:', error);
            alert('Failed to clear chat history');
        }
    }

    setInputState(enabled) {
        this.messageInput.disabled = !enabled;
        this.sendButton.disabled = !enabled;
    }

    scrollToBottom() {
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

// Initialize chat app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ChatApp();
});
