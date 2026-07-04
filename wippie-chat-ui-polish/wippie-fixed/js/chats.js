/**
 * Wippie Chat - Chats List Module
 * Fixed: pin by chatId string, search all contacts, blocked works
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = Storage.requireAuth();
  if (!user) return;

  const fresh = await Storage.getCurrentUserAsync();
  const currentUser = fresh || user;

  // Sidebar setup
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.dataset.page === 'chats') item.classList.add('active');
  });
  const menuBtn = document.getElementById('mobileMenuBtn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  menuBtn?.addEventListener('click', () => { sidebar?.classList.toggle('open'); overlay?.classList.toggle('active'); });
  overlay?.addEventListener('click', () => { sidebar?.classList.remove('open'); overlay?.classList.remove('active'); });

  const sidebarName = document.getElementById('sidebarUserName');
  const sidebarAvatar = document.getElementById('sidebarUserAvatar');
  if (sidebarName) sidebarName.textContent = currentUser.username || '';
  if (sidebarAvatar) sidebarAvatar.src = currentUser.avatar || Storage.defaultAvatar(currentUser.username || 'U');

  // Load contacts, chats, blocked from MySQL
  const [contacts, chats, blockedRaw] = await Promise.all([
    Storage.getContactsAsync(currentUser.id),
    Storage.getChatsAsync(currentUser.id),
    Storage._get(`/contacts/blocked?userId=${currentUser.id}`)
  ]);

  const blocked = Array.isArray(blockedRaw) ? blockedRaw.map(c => String(c.id)) : [];

  // Pin state — key is chatId string (e.g. "1_2"), scoped per user so
  // different accounts on the same browser don't share pinned chats.
  const pinKey = `wippie_pinned_chats_${currentUser.id}`;
  let pinnedChatIds = JSON.parse(localStorage.getItem(pinKey) || '[]');

  // Normalize: contactId as string, pinned by chatId
  let normalizedChats = chats.map(chat => ({
    ...chat,
    contactId: String(chat.contactId),
    chatIdStr: String(chat.id), // e.g. "1_2"
    pinned: pinnedChatIds.includes(String(chat.id))
  }));

  normalizedChats.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));

  function renderChats(search = '') {
    const pinnedList = document.getElementById('pinnedChats');
    const recentList = document.getElementById('recentChats');

    const unblockedContacts = contacts.filter(c => !blocked.includes(String(c.id)));

    if (search) {
      // Search: all saved contacts + chat last message
      const matchedContacts = unblockedContacts.filter(c =>
          c.name.toLowerCase().includes(search)
      );

      const matchedByMsg = normalizedChats.filter(chat => {
        const contact = contacts.find(c => String(c.id) === chat.contactId);
        return contact &&
            !blocked.includes(String(contact.id)) &&
            chat.lastMessage &&
            chat.lastMessage.toLowerCase().includes(search) &&
            !matchedContacts.find(mc => String(mc.id) === chat.contactId);
      });

      pinnedList.innerHTML = '<p class="empty-state empty-state-compact">No pinned chats</p>';

      const results = [
        ...matchedContacts.map(contact => {
          const existingChat = normalizedChats.find(c => c.contactId === String(contact.id));
          return renderContactRow(contact, existingChat);
        }),
        ...matchedByMsg.map(chat => {
          const contact = contacts.find(c => String(c.id) === chat.contactId);
          return renderChatRow(chat, contact);
        })
      ];

      recentList.innerHTML = results.length
          ? results.join('')
          : '<p class="empty-state empty-state-compact">No results found</p>';

      if (typeof lucide !== 'undefined') lucide.createIcons();
      return;
    }

    // Normal view
    const validChats = normalizedChats.filter(chat => {
      const contact = contacts.find(c => String(c.id) === chat.contactId);
      return contact && !blocked.includes(String(contact.id));
    });

    const pinned = validChats.filter(c => c.pinned);
    const recent = validChats.filter(c => !c.pinned);

    pinnedList.innerHTML = pinned.length
        ? pinned.map(chat => {
          const contact = contacts.find(c => String(c.id) === chat.contactId);
          return renderChatRow(chat, contact);
        }).join('')
        : '<p class="empty-state empty-state-compact">No pinned chats</p>';

    recentList.innerHTML = recent.length
        ? recent.map(chat => {
          const contact = contacts.find(c => String(c.id) === chat.contactId);
          return renderChatRow(chat, contact);
        }).join('')
        : '<p class="empty-state empty-state-compact">No recent chats. Add contacts to start!</p>';

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function renderChatRow(chat, contact) {
    if (!contact) return '';
    const avatar = contact.avatar || Storage.defaultAvatar(contact.name);
    const pinIcon = chat.pinned ? 'pin-off' : 'pin';
    const pinTitle = chat.pinned ? 'Unpin' : 'Pin';
    return `
      <div class="chat-item glass-card" style="cursor:pointer;" onclick="window.location.href='chat-room.html?contact=${contact.id}'">
        <div class="avatar-wrapper">
          <img src="${avatar}" alt="" class="avatar">
          <span class="online-dot ${contact.online ? '' : 'offline'}"></span>
        </div>
        <div class="chat-item-content">
          <div class="chat-item-top">
            <span class="chat-item-name">${contact.name}</span>
            <span class="chat-item-time">${Storage.formatRelative(chat.lastMessageTime)}</span>
          </div>
          <p class="chat-item-preview">${chat.lastMessage || ''}</p>
        </div>
        <div class="chat-item-meta">
          ${chat.pinned ? '<i data-lucide="pin" class="pin-icon"></i>' : ''}
          ${chat.unread > 0 ? `<span class="badge">${chat.unread}</span>` : ''}
          <button class="btn-icon" onclick="event.stopPropagation(); togglePin('${chat.chatIdStr}')" title="${pinTitle}">
            <i data-lucide="${pinIcon}"></i>
          </button>
        </div>
      </div>
    `;
  }

  function renderContactRow(contact, existingChat) {
    const avatar = contact.avatar || Storage.defaultAvatar(contact.name);
    return `
      <div class="chat-item glass-card" style="cursor:pointer;" onclick="window.location.href='chat-room.html?contact=${contact.id}'">
        <div class="avatar-wrapper">
          <img src="${avatar}" alt="" class="avatar">
          <span class="online-dot offline"></span>
        </div>
        <div class="chat-item-content">
          <div class="chat-item-top">
            <span class="chat-item-name">${contact.name}</span>
            <span class="chat-item-time">${existingChat ? Storage.formatRelative(existingChat.lastMessageTime) : ''}</span>
          </div>
          <p class="chat-item-preview">${existingChat ? existingChat.lastMessage : 'Tap to start chatting'}</p>
        </div>
        <div class="chat-item-meta"></div>
      </div>
    `;
  }

  // Pin toggle — by chatId string e.g. "1_2"
  window.togglePin = function(chatIdStr) {
    const idx = pinnedChatIds.indexOf(String(chatIdStr));
    if (idx === -1) {
      pinnedChatIds.push(String(chatIdStr));
      Auth.toast('Chat pinned! 📌', 'success');
    } else {
      pinnedChatIds.splice(idx, 1);
      Auth.toast('Chat unpinned', 'info');
    }
    localStorage.setItem(pinKey, JSON.stringify(pinnedChatIds));
    normalizedChats.forEach(c => { c.pinned = pinnedChatIds.includes(c.chatIdStr); });
    renderChats(document.getElementById('searchChats')?.value.toLowerCase().trim() || '');
  };

  document.getElementById('searchChats')?.addEventListener('input', (e) => {
    renderChats(e.target.value.toLowerCase().trim());
  });

  renderChats();
  if (typeof lucide !== 'undefined') lucide.createIcons();

  // ==========================
  // Live refresh — WhatsApp-style
  // ==========================
  // Re-derive the chats list from messages periodically so a chat's
  // preview/time jumps to the top the moment the other person replies,
  // without the user needing to manually refresh the page.
  const CHATS_POLL_INTERVAL_MS = 4000;
  let chatsPollTimer = null;

  async function refreshChats() {
    const latestChats = await Storage.getChatsAsync(currentUser.id);
    if (!Array.isArray(latestChats)) return;

    normalizedChats = latestChats.map(chat => ({
      ...chat,
      contactId: String(chat.contactId),
      chatIdStr: String(chat.id),
      pinned: pinnedChatIds.includes(String(chat.id))
    }));
    normalizedChats.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));

    renderChats(document.getElementById('searchChats')?.value.toLowerCase().trim() || '');
  }

  function startChatsPolling() {
    stopChatsPolling();
    chatsPollTimer = setInterval(refreshChats, CHATS_POLL_INTERVAL_MS);
  }

  function stopChatsPolling() {
    if (chatsPollTimer) {
      clearInterval(chatsPollTimer);
      chatsPollTimer = null;
    }
  }

  startChatsPolling();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopChatsPolling();
    else { refreshChats(); startChatsPolling(); }
  });
  window.addEventListener('beforeunload', stopChatsPolling);
});