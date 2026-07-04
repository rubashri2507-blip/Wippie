/**
 * Wippie Chat - AI Assistant Page Module
 * Fixed: Uses Claude API via BuddyAI.handleUserMessage()
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = Sidebar.init('ai-assistant');
  if (!user) return;

  const messagesContainer = document.getElementById('aiPageMessages');
  const input = document.getElementById('aiPageInput');
  const sendBtn = document.getElementById('aiPageSend');
  const quickActions = document.getElementById('aiPageQuickActions');

  // Quick action buttons — same as BuddyAI
  BuddyAI.quickActions.forEach(action => {
    const btn = document.createElement('button');
    btn.className = 'buddy-quick-btn';
    btn.textContent = action.label;
    btn.addEventListener('click', () => handleMessage(action.query));
    quickActions?.appendChild(btn);
  });

  // Greeting
  addBotMessage("Hi! I'm Buddy AI 🤖 Ask me anything about Wippie Chat or any general topic!", true);

  sendBtn?.addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    handleMessage(text);
  });

  input?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendBtn.click();
  });

  async function handleMessage(text) {
    addUserMessage(text);
    showTyping();

    // Use BuddyAI conversation history + Claude API
    BuddyAI.conversationHistory.push({ role: 'user', content: text });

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
- Use emojis occasionally
App features: Chat with contacts, pin chats/messages, search contacts, block/unblock contacts, save memories from messages, play mini games (Tic Tac Toe, Rock Paper Scissors, Memory Card), edit profile, change theme (Light/Dark/System).`,
          messages: BuddyAI.conversationHistory
        })
      });

      const data = await response.json();
      const reply = data.content?.[0]?.text || "Sorry, I couldn't get a response. Try again!";

      BuddyAI.conversationHistory.push({ role: 'assistant', content: reply });
      if (BuddyAI.conversationHistory.length > 10) {
        BuddyAI.conversationHistory = BuddyAI.conversationHistory.slice(-10);
      }

      hideTyping();
      addBotMessage(reply);

    } catch (err) {
      hideTyping();
      addBotMessage(BuddyAI.fallbackResponse(text));
    }
  }

  function addUserMessage(text) {
    const msg = document.createElement('div');
    msg.className = 'buddy-msg user';
    msg.textContent = text;
    messagesContainer.appendChild(msg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function addBotMessage(text, instant = false) {
    const msg = document.createElement('div');
    msg.className = 'buddy-msg bot';
    messagesContainer.appendChild(msg);

    if (instant) {
      msg.textContent = text;
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
      return;
    }

    let i = 0;
    const interval = setInterval(() => {
      msg.textContent += text[i];
      i++;
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
      if (i >= text.length) clearInterval(interval);
    }, 15);
  }

  function showTyping() {
    document.getElementById('aiPageTyping')?.classList.add('active');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function hideTyping() {
    document.getElementById('aiPageTyping')?.classList.remove('active');
  }
});
