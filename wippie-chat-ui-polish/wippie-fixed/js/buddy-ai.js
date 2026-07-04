/**
 * Wippie Chat - Buddy AI Assistant
 * Fixed: Uses Claude API for real answers, not just keyword matching
 */

const BuddyAI = {
  isOpen: false,
  conversationHistory: [],

  quickActions: [
    { label: 'How to chat?', query: 'how do chats work in this app?' },
    { label: 'Add contacts', query: 'how to add a contact?' },
    { label: 'Change theme', query: 'how to change the theme?' },
    { label: 'Play games', query: 'what games are available?' }
  ],

  init() {
    this.injectWidget();
    this.bindEvents();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  },

  injectWidget() {
    if (document.getElementById('buddyAiFab')) return;

    const widget = document.createElement('div');
    widget.innerHTML = `
      <button class="buddy-ai-fab" id="buddyAiFab" aria-label="Open Buddy AI">
        <i data-lucide="bot"></i>
      </button>
      <div class="buddy-ai-window" id="buddyAiWindow">
        <div class="buddy-ai-header">
          <div class="buddy-avatar">🤖</div>
          <div class="buddy-ai-header-info">
            <h4>Buddy AI</h4>
            <p>Online • Ready to help</p>
          </div>
          <div class="buddy-ai-controls">
            <button id="buddyMinimize" aria-label="Minimize"><i data-lucide="minus"></i></button>
            <button id="buddyClose" aria-label="Close"><i data-lucide="x"></i></button>
          </div>
        </div>
        <div class="buddy-ai-messages" id="buddyMessages"></div>
        <div class="buddy-typing" id="buddyTyping">
          <span></span><span></span><span></span>
        </div>
        <div class="buddy-quick-actions" id="buddyQuickActions"></div>
        <div class="buddy-ai-input">
          <input type="text" id="buddyInput" placeholder="Ask Buddy anything..." autocomplete="off">
          <button id="buddySend" aria-label="Send"><i data-lucide="send"></i></button>
        </div>
      </div>
    `;
    document.body.appendChild(widget);

    const quickContainer = document.getElementById('buddyQuickActions');
    this.quickActions.forEach(action => {
      const btn = document.createElement('button');
      btn.className = 'buddy-quick-btn';
      btn.textContent = action.label;
      btn.addEventListener('click', () => this.handleUserMessage(action.query));
      quickContainer.appendChild(btn);
    });
  },

  bindEvents() {
    document.getElementById('buddyAiFab')?.addEventListener('click', () => this.toggle());
    document.getElementById('buddyClose')?.addEventListener('click', () => this.close());
    document.getElementById('buddyMinimize')?.addEventListener('click', () => this.close());
    document.getElementById('buddySend')?.addEventListener('click', () => this.sendMessage());
    document.getElementById('buddyInput')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });
  },

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  },

  open() {
    this.isOpen = true;
    document.getElementById('buddyAiWindow')?.classList.add('open');
    document.getElementById('buddyAiFab')?.classList.add('hidden');

    const messages = document.getElementById('buddyMessages');
    if (messages && messages.children.length === 0) {
      this.addBotMessage("Hi! I'm Buddy AI 🤖 I can answer any question about Wippie Chat or general topics. How can I help you?", true);
    }
  },

  close() {
    this.isOpen = false;
    document.getElementById('buddyAiWindow')?.classList.remove('open');
    document.getElementById('buddyAiFab')?.classList.remove('hidden');
  },

  sendMessage() {
    const input = document.getElementById('buddyInput');
    const text = input?.value.trim();
    if (!text) return;
    input.value = '';
    this.handleUserMessage(text);
  },

  async handleUserMessage(text) {
    this.addUserMessage(text);
    this.showTyping();

    // Add to conversation history
    this.conversationHistory.push({ role: 'user', content: text });

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1000,
          system: `You are Buddy AI, a friendly assistant built into Wippie Chat app. 
You help users with:
- How to use Wippie Chat features (chats, contacts, profile, memories, games, settings, themes)
- General questions on any topic
- Keep answers short and friendly (2-4 sentences max)
- Use emojis occasionally to be friendly
App features: Chat with contacts, pin chats/messages, search contacts, block contacts, save memories from messages, play mini games (Tic Tac Toe, Rock Paper Scissors, Memory Card), edit profile, change theme (Light/Dark/System), manage settings.`,
          messages: this.conversationHistory
        })
      });

      const data = await response.json();
      const reply = data.content?.[0]?.text || "Sorry, I couldn't get a response. Try again!";

      // Add assistant reply to history
      this.conversationHistory.push({ role: 'assistant', content: reply });

      // Keep history to last 10 messages only
      if (this.conversationHistory.length > 10) {
        this.conversationHistory = this.conversationHistory.slice(-10);
      }

      this.hideTyping();
      this.addBotMessage(reply);

    } catch (err) {
      this.hideTyping();
      // Fallback to keyword responses if API fails
      this.addBotMessage(this.fallbackResponse(text));
    }
  },

  fallbackResponse(text) {
    const q = text.toLowerCase();
    if (q.includes('chat') || q.includes('message')) return "Go to the Chats page to see all your conversations! You can pin, search, and open any chat. 💬";
    if (q.includes('contact') || q.includes('friend') || q.includes('add')) return "Go to Contacts page to add friends! Enter their name and phone number. 👥";
    if (q.includes('block')) return "Open Contacts, find the person, and click Block. They'll be moved to your blocked list. 🚫";
    if (q.includes('pin')) return "In a chat, click the pin icon on any message to pin it. In Chats list, click the pin button on a chat to pin it. 📌";
    if (q.includes('theme') || q.includes('dark') || q.includes('light')) return "Go to Settings > Appearance to switch between Light, Dark, or System theme! 🌙";
    if (q.includes('game') || q.includes('play')) return "Go to Games page for Tic Tac Toe, Rock Paper Scissors, and Memory Card! 🎮";
    if (q.includes('memor')) return "In any chat, click the bookmark icon on a message to save it to Memories! 💜";
    if (q.includes('profile')) return "Go to Profile page to view your info, or Edit Profile to update your picture and bio! 👤";
    if (q.includes('setting')) return "Settings page has theme, notifications, privacy options, and blocked contacts! ⚙️";
    return "I'm here to help! Ask me about chats, contacts, games, settings, or anything else! 😊";
  },

  addUserMessage(text) {
    const container = document.getElementById('buddyMessages');
    if (!container) return;
    const msg = document.createElement('div');
    msg.className = 'buddy-msg user';
    msg.textContent = text;
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
  },

  addBotMessage(text, instant = false) {
    const container = document.getElementById('buddyMessages');
    if (!container) return;

    const msg = document.createElement('div');
    msg.className = 'buddy-msg bot';

    if (instant) {
      msg.textContent = text;
      container.appendChild(msg);
      container.scrollTop = container.scrollHeight;
      return;
    }

    container.appendChild(msg);
    let i = 0;
    const interval = setInterval(() => {
      msg.textContent += text[i];
      i++;
      container.scrollTop = container.scrollHeight;
      if (i >= text.length) clearInterval(interval);
    }, 15);
  },

  showTyping() {
    document.getElementById('buddyTyping')?.classList.add('active');
  },

  hideTyping() {
    document.getElementById('buddyTyping')?.classList.remove('active');
  }
};

document.addEventListener('DOMContentLoaded', () => BuddyAI.init());
