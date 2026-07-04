/**
 * Wippie Chat - API Storage Manager
 * localStorage-ஐ விட்டு Spring Boot backend API use பண்றோம்
 * மத்த எந்த JS file-உம் மாத்த வேண்டாம் — இந்த file மட்டும் மாத்தினா போதும்
 */

// ==========================================
// BACKEND URL — IntelliJ run பண்ணும் போது
// ==========================================
const API_BASE = 'http://localhost:8080/api';

// ==========================================
// SESSION — இன்னும் localStorage use பண்றோம்
// (userId மட்டும் save பண்றோம், data இல்ல)
// ==========================================
const StorageKeys = {
  SESSION: 'wippie_session',
  REMEMBER: 'wippie_remember',
  SETTINGS: 'wippie_settings',
  GAME_SCORES: 'wippie_game_scores',
  MEMORIES: 'wippie_memories',
};

const Storage = {

  // ==========================================
  // API HELPER — fetch wrapper
  // ==========================================
  async _post(endpoint, data) {
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('API POST error:', e);
      return { error: 'Server connection failed. IntelliJ run ஆகுதா check பண்ணுங்க.' };
    }
  },

  async _get(endpoint) {
    try {
      const res = await fetch(`${API_BASE}${endpoint}`);
      return await res.json();
    } catch (e) {
      console.error('API GET error:', e);
      return null;
    }
  },

  async _put(endpoint, data) {
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('API PUT error:', e);
      return { error: 'Server error' };
    }
  },

  async _delete(endpoint) {
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, { method: 'DELETE' });
      return await res.json();
    } catch (e) {
      console.error('API DELETE error:', e);
      return { error: 'Server error' };
    }
  },

  // ==========================================
  // AUTH — Register & Login
  // ==========================================
  async registerUser({ username, email, password }) {
    const result = await this._post('/auth/register', { username, email, password });
    if (result.error) return { success: false, error: result.error };
    return { success: true, userId: result.userId };
  },

  async loginUser(email, password) {
    const result = await this._post('/auth/login', { email, password });
    if (result.error) return { success: false, error: result.error };
    return { success: true, user: result.user };
  },

  // ==========================================
  // SESSION — localStorage-ல் userId save
  // ==========================================
  getSession() {
    try {
      const raw = localStorage.getItem(StorageKeys.SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },

  setSession(userId) {
    localStorage.setItem(StorageKeys.SESSION, JSON.stringify({
      userId,
      loginTime: new Date().toISOString()
    }));
    // Current user cache clear
    this._cachedUser = null;
  },

  clearSession() {
    localStorage.removeItem(StorageKeys.SESSION);
    this._cachedUser = null;
  },

  // ==========================================
  // CURRENT USER — API from backend
  // ==========================================
  _cachedUser: null,

  async getCurrentUserAsync() {
    if (this._cachedUser) return this._cachedUser;
    const session = this.getSession();
    if (!session) return null;
    const user = await this._get(`/users/${session.userId}`);
    if (user && user.id) {
      this._cachedUser = user;
      return user;
    }
    return null;
  },

  // Sync version — cached user return பண்றோம் (auth.js, sidebar use pannum)

  getCurrentUser() {
    return this._cachedUser;
  },

  requireAuth(redirectTo = 'login.html') {
    const session = this.getSession();
    if (!session) {
      window.location.href = redirectTo;
      return null;
    }
    if (!this._cachedUser) {
      this.getCurrentUserAsync().then(user => {
        if (!user) {
          window.location.href = redirectTo;
          return;
        }
        this._cachedUser = user;
        // Dashboard-ல் username update பண்றோம்
        const welcomeEl = document.getElementById('welcomeName');
        const sidebarName = document.getElementById('sidebarUserName');
        const sidebarAvatar = document.getElementById('sidebarUserAvatar');
        if (welcomeEl) welcomeEl.textContent = user.username || user.name || '';
        if (sidebarName) sidebarName.textContent = user.username || user.name || '';
        if (sidebarAvatar) {
          sidebarAvatar.src = user.avatar || Storage.defaultAvatar(user.username || 'U');
        }
      });
      return { id: session.userId, username: '', avatar: '', profileComplete: true };
    }
    return this._cachedUser;
  },

  // ==========================================
  // USER PROFILE — update
  // ==========================================
  async updateUser(userId, updates) {
    const result = await this._put(`/users/${userId}`, updates);
    if (result.success) this._cachedUser = null; // Cache refresh
    return result.success;
  },

  // ==========================================
  // CONTACTS
  // ==========================================
  async getContactsAsync(userId) {
    const data = await this._get(`/contacts?userId=${userId}`);
    if (!Array.isArray(data)) return [];

    // Backend data-ஐ frontend format-க்கு convert பண்றோம்
    return data.map(c => ({
      id: c.id.toString(),
      name: c.name || '',
      phone: c.phone || '',
      avatar: c.avatar || Storage.defaultAvatar(c.name || 'U'),
      favorite: c.favorite || false,
      blocked: c.blocked || false,
      online: false,
      lastSeen: new Date().toISOString()
    }));
  },

  async saveContacts(userId, contacts) {
    // Individual add/delete API calls use பண்றோம் — contacts.js handle பண்றது
    // No local cache needed; always fetch from backend
  },

  async addContact(ownerId, contactData) {
    return await this._post('/contacts', { ownerId, ...contactData });
  },

  async deleteContact(contactId) {
    return await this._delete(`/contacts/${contactId}`);
  },

  async blockContact(contactId) {
    return await this._put(`/contacts/${contactId}/block`, {});
  },

  async unblockContact(contactId) {
    return await this._put(`/contacts/${contactId}/unblock`, {});
  },

  // ==========================================
  // BLOCKED USERS — backend API
  // ==========================================
  async getBlockedAsync(userId) {
    const data = await this._get(`/contacts/blocked?userId=${userId}`);
    if (!Array.isArray(data)) return [];
    return data.map(c => String(c.id));
  },

  // Sync fallback (returns [] — use getBlockedAsync when possible)
  getBlocked(userId) {
    return [];
  },

  async saveBlocked(userId, blockedIds) {
    // contacts.js already calls block/unblock API — nothing extra needed here
  },

  // ==========================================
  // CHATS — messages-இல் இருந்து derive பண்றோம்
  // ==========================================
  _chatsCache: {},

  async getChatsAsync(userId) {
    const messages = await this._get(`/chats?userId=${userId}`);
    if (!Array.isArray(messages)) return [];

    // Unique chat partners தெரியுது
    const chatMap = {};
    messages.forEach(msg => {
      const partnerId = msg.senderId === parseInt(userId) ? msg.receiverId : msg.senderId;
      const chatId = msg.chatId;
      if (!chatMap[chatId] || new Date(msg.timestamp) > new Date(chatMap[chatId].lastMessageTime)) {
        chatMap[chatId] = {
          id: chatId,
          contactId: partnerId.toString(),
          lastMessage: msg.content,
          lastMessageTime: msg.timestamp,
          pinned: false,
          unread: 0
        };
      }
    });
    return Object.values(chatMap);
  },

  getChats(userId) {
    if (this._chatsCache[userId]) return this._chatsCache[userId];
    this.getChatsAsync(userId).then(chats => {
      this._chatsCache[userId] = chats;
    });
    return this._chatsCache[userId] || [];
  },

  saveChats(userId, chats) {
    this._chatsCache[userId] = chats;
  },

  // ==========================================
  // MESSAGES
  // ==========================================
  _messagesCache: {},

  async getMessagesAsync(chatId, userId) {
    // chatId = "senderId_receiverId" format
    if(!chatId|| !userId) return[];
    const parts = chatId.split('_');
    if (parts.length < 2) return [];
    const otherId = parts[0] === userId.toString() ? parts[1] : parts[0];
    const messages = await this._get(`/messages?senderId=${userId}&receiverId=${otherId}`);
    return Array.isArray(messages) ? messages.map(m => ({
      id: m.id.toString(),
      text: m.content,
      sender: m.senderId.toString() === userId.toString() ? 'me' : 'them',
      timestamp: m.timestamp,
      type: m.type || 'text'
    })) : [];
  },

  getMessages(chatId) {
    if (this._messagesCache[chatId]) return this._messagesCache[chatId];
    return this._messagesCache[chatId] || [];
  },

  saveMessages(chatId, messages) {
    this._messagesCache[chatId] = messages;
  },

  async sendMessage(senderId, receiverId, content, type = 'text') {
    return await this._post('/messages', { senderId, receiverId, content, type });
  },

  // ==========================================
  // MEMORIES — localStorage (backend இல்ல)
  // ==========================================
  getMemories(userId) {
    try {
      const all = JSON.parse(localStorage.getItem(StorageKeys.MEMORIES) || '{}');
      return all[userId] || [];
    } catch { return []; }
  },

  saveMemories(userId, memories) {
    try {
      const all = JSON.parse(localStorage.getItem(StorageKeys.MEMORIES) || '{}');
      all[userId] = memories;
      localStorage.setItem(StorageKeys.MEMORIES, JSON.stringify(all));
    } catch {}
  },

  // ==========================================
  // SETTINGS — localStorage
  // ==========================================
  getSettings(userId) {
    try {
      const all = JSON.parse(localStorage.getItem(StorageKeys.SETTINGS) || '{}');
      return all[userId] || {
        theme: 'system',
        notifications: true,
        sound: true,
        profileVisibility: 'everyone',
        lastSeenVisibility: 'everyone'
      };
    } catch {
      return { theme: 'system', notifications: true, sound: true, profileVisibility: 'everyone', lastSeenVisibility: 'everyone' };
    }
  },

  saveSettings(userId, settings) {
    try {
      const all = JSON.parse(localStorage.getItem(StorageKeys.SETTINGS) || '{}');
      all[userId] = settings;
      localStorage.setItem(StorageKeys.SETTINGS, JSON.stringify(all));
    } catch {}
  },

  // ==========================================
  // GAME SCORES — localStorage
  // ==========================================
  getGameScores(userId) {
    try {
      const all = JSON.parse(localStorage.getItem(StorageKeys.GAME_SCORES) || '{}');
      return all[userId] || { tictactoe: 0, rps: 0, memory: 0 };
    } catch { return { tictactoe: 0, rps: 0, memory: 0 }; }
  },

  saveGameScores(userId, scores) {
    try {
      const all = JSON.parse(localStorage.getItem(StorageKeys.GAME_SCORES) || '{}');
      all[userId] = scores;
      localStorage.setItem(StorageKeys.GAME_SCORES, JSON.stringify(all));
    } catch {}
  },

  // ==========================================
  // REMEMBER ME — localStorage
  // ==========================================
  getRememberMe() {
    try {
      const raw = localStorage.getItem(StorageKeys.REMEMBER);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },

  setRememberMe(data) {
    if (data) localStorage.setItem(StorageKeys.REMEMBER, JSON.stringify(data));
    else localStorage.removeItem(StorageKeys.REMEMBER);
  },

  // ==========================================
  // UTILITY FUNCTIONS — மாத்தல் இல்ல
  // ==========================================
  generateId() {
    return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  },

  formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  },

  formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  },

  formatRelative(iso) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return this.formatDate(iso);
  },

  defaultAvatar(name = 'U') {
    const initial = (name.charAt(0) || 'U').toUpperCase();
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#3b82f6'];
    const color = colors[initial.charCodeAt(0) % colors.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="${color}" width="100" height="100" rx="50"/><text x="50" y="58" text-anchor="middle" fill="white" font-size="40" font-family="Poppins,sans-serif">${initial}</text></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  },

  readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
};
