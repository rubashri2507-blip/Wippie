/**
 * Wippie Chat - Chat Room Module (FULL FIXED + FILE UPLOAD)
 */

const ChatRoom = {
  user: null,
  contact: null,
  chatId: null,
  messages: [],
  _pollTimer: null,
  POLL_INTERVAL_MS: 3000,
  _pinnedMsgId: null,

  async init() {
    this.user = Storage.requireAuth();
    if (!this.user) return;

    const fresh = await Storage.getCurrentUserAsync();
    if (fresh) this.user = fresh;

    const params = new URLSearchParams(window.location.search);
    const contactId = params.get('contact');
    if (!contactId) {
      window.location.href = 'chats.html';
      return;
    }

    const contacts = await Storage.getContactsAsync(this.user.id);
    this.contact = contacts.find(c => String(c.id) === String(contactId));

    if (!this.contact) {
      Auth.toast('Contact not found', 'error');
      window.location.href = 'contacts.html';
      return;
    }

    const uid = parseInt(this.user.id);
    const cid = parseInt(contactId);
    this.chatId = uid < cid ? `${uid}_${cid}` : `${cid}_${uid}`;

    this._pinnedMsgId =
        localStorage.getItem(`wippie_pinned_msg_${this.chatId}`) || null;

    await this.loadMessages();

    this.renderHeader();
    this.renderMessages();
    this.bindEvents();
    this.scrollToBottom();

    this.startPolling();

    window.addEventListener('beforeunload', () => this.stopPolling());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stopPolling();
      else this.startPolling();
    });
  },

  async loadMessages() {
    const [mine, theirs] = await Promise.all([
      Storage._get(`/messages?senderId=${this.user.id}&receiverId=${this.contact.id}`),
      Storage._get(`/messages?senderId=${this.contact.id}&receiverId=${this.user.id}`)
    ]);

    const merged = [...(mine || []), ...(theirs || [])];

    const seen = new Set();
    const unique = merged.filter(m => {
      const id = String(m.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });

    unique.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    this.messages = unique.map(m => ({
      id: String(m.id),
      chatId: m.chatId,
      senderId:
          String(m.senderId) === String(this.user.id) ? 'me' : String(m.senderId),
      text: m.content || m.fileUrl,
      fileType: m.type || 'text',
      timestamp: m.timestamp,
      status: 'seen',
      pinned: String(m.id) === this._pinnedMsgId
    }));
  },

  startPolling() {
    this.stopPolling();
    this._pollTimer = setInterval(() => this.pollNewMessages(), this.POLL_INTERVAL_MS);
  },

  stopPolling() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
  },

  async pollNewMessages() {
    const existingIds = new Set(this.messages.map(m => m.id));
    const wasAtBottom = this.isNearBottom();

    const [mine, theirs] = await Promise.all([
      Storage._get(`/messages?senderId=${this.user.id}&receiverId=${this.contact.id}`),
      Storage._get(`/messages?senderId=${this.contact.id}&receiverId=${this.user.id}`)
    ]);

    const merged = [...(mine || []), ...(theirs || [])];

    const seen = new Set();
    const unique = merged.filter(m => {
      const id = String(m.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });

    const incoming = unique
        .filter(m => !existingIds.has(String(m.id)))
        .map(m => ({
          id: String(m.id),
          chatId: m.chatId,
          senderId:
              String(m.senderId) === String(this.user.id) ? 'me' : String(m.senderId),
          text: m.content || m.fileUrl,
          fileType: m.type || 'text',
          timestamp: m.timestamp,
          status: 'seen',
          pinned: String(m.id) === this._pinnedMsgId
        }));

    if (!incoming.length) return;

    this.messages.push(...incoming);
    this.messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    this.renderMessages();

    if (wasAtBottom) this.scrollToBottom();
  },

  isNearBottom() {
    const c = document.getElementById('chatMessages');
    if (!c) return true;
    return c.scrollHeight - c.scrollTop - c.clientHeight < 80;
  },

  renderHeader() {
    document.getElementById('chatContactName').textContent = this.contact.name;
    document.getElementById('chatContactAvatar').src =
        this.contact.avatar || Storage.defaultAvatar(this.contact.name);
  },

  renderMessages() {
    const container = document.getElementById('chatMessages');
    const pinnedBar = document.getElementById('pinnedBar');

    const pinnedMsg = this.messages.find(m => m.pinned);

    if (pinnedMsg && pinnedBar) {
      pinnedBar.classList.remove('hidden');
      pinnedBar.innerHTML = `📌 ${pinnedMsg.text}`;
    } else if (pinnedBar) {
      pinnedBar.classList.add('hidden');
    }

    if (!this.messages.length) {
      container.innerHTML =
          '<div class="empty-state">No messages yet 👋</div>';
      return;
    }

    container.innerHTML = this.messages.map(msg => {
      const isSent = msg.senderId === 'me';

      let content = '';

      if (msg.fileType === 'image') {
        content = `<img src="${msg.text}" class="chat-image" />`;
      } else if (msg.fileType === 'file') {
        content = `
          <a href="${msg.text}" target="_blank" class="file-link">
            📎 Download File
          </a>
        `;
      } else {
        content = msg.text;
      }

      return `
        <div class="message ${isSent ? 'sent' : 'received'}"
             data-id="${msg.id}">
          <div class="message-bubble">${content}</div>

          <div class="message-meta">
            <span>${Storage.formatTime(msg.timestamp)}</span>

            <button onclick="ChatRoom.pinMessage('${msg.id}')">
              📌
            </button>

            <button onclick="ChatRoom.saveToMemory('${msg.id}')">
              💾
            </button>
          </div>
        </div>
      `;
    }).join('');

    if (typeof lucide !== 'undefined') lucide.createIcons();
  },

  bindEvents() {
    const sendBtn = document.getElementById('sendBtn');
    const input = document.getElementById('messageInput');

    sendBtn?.addEventListener('click', () => this.sendMessage());

    input?.addEventListener('keypress', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // 🔥 FILE UPLOAD ENABLED
    document.getElementById('attachBtn')?.addEventListener('click', () => {
      document.getElementById('fileInput')?.click();
    });

    document.getElementById('fileInput')?.addEventListener('change', e => {
      const file = e.target.files[0];
      if (file) this.sendFileMessage(file);
    });
  },

  async sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';

    const saved = await Storage.sendMessage(
        this.user.id,
        this.contact.id,
        text,
        'text'
    );

    if (!saved) {
      Auth.toast('Send failed', 'error');
      return;
    }

    this.messages.push({
      id: String(saved.id),
      chatId: saved.chatId,
      senderId: 'me',
      text: saved.content,
      fileType: 'text',
      timestamp: saved.timestamp,
      status: 'sent',
      pinned: false
    });

    this.renderMessages();
    this.scrollToBottom();
  },

  // 🚀 FILE UPLOAD CORE FUNCTION
  async sendFileMessage(file) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('senderId', this.user.id);
    formData.append('receiverId', this.contact.id);
    formData.append(
        'type',
        file.type.startsWith('image') ? 'image' : 'file'
    );

    try {
      const res = await fetch(
          'http://localhost:8080/api/messages/upload',
          {
            method: 'POST',
            body: formData
          }
      );

      const saved = await res.json();

      if (!saved) {
        Auth.toast('Upload failed', 'error');
        return;
      }

      this.messages.push({
        id: String(saved.id),
        chatId: saved.chatId,
        senderId: 'me',
        text: saved.fileUrl,
        fileType: saved.type,
        timestamp: saved.timestamp,
        status: 'sent',
        pinned: false
      });

      this.renderMessages();
      this.scrollToBottom();
    } catch (err) {
      console.error(err);
      Auth.toast('Upload error', 'error');
    }
  },

  pinMessage(msgId) {
    const msg = this.messages.find(m => m.id === msgId);
    if (!msg) return;

    const wasPinned = msg.pinned;

    this.messages.forEach(m => (m.pinned = false));

    if (!wasPinned) {
      msg.pinned = true;
      this._pinnedMsgId = msgId;
      localStorage.setItem(
          `wippie_pinned_msg_${this.chatId}`,
          msgId
      );
    } else {
      this._pinnedMsgId = null;
      localStorage.removeItem(
          `wippie_pinned_msg_${this.chatId}`
      );
    }

    this.renderMessages();
  },

  scrollToBottom() {
    const c = document.getElementById('chatMessages');
    if (c) c.scrollTop = c.scrollHeight;
  },

  saveToMemory(msgId) {
    const msg = this.messages.find(m => m.id === msgId);
    if (!msg) return;

    const memories = Storage.getMemories(this.user.id);

    if (memories.some(m => m.messageId === msgId)) return;

    memories.unshift({
      id: Storage.generateId(),
      messageId: msgId,
      text: msg.text,
      timestamp: msg.timestamp
    });

    Storage.saveMemories(this.user.id, memories);
  }
};

document.addEventListener('DOMContentLoaded', () =>
    ChatRoom.init()
);