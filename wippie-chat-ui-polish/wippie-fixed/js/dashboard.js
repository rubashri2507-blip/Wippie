/**
 * Wippie Chat - Dashboard Module
 * Fixed: async contact/chat loading from backend
 */

document.addEventListener('DOMContentLoaded', async () => {

  // ==========================
  // Mobile Sidebar Menu
  // ==========================
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const sidebar = document.getElementById("sidebar");
  const sidebarOverlay = document.getElementById("sidebarOverlay");
  const sidebarLogo = document.getElementById("sidebarLogo");

  function openSidebar() {
    sidebar.classList.add("open");
    sidebarOverlay.classList.add("active");
    mobileMenuBtn.style.display = "none";
  }

  function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("active");
    mobileMenuBtn.style.display = "flex";
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", openSidebar);
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
  }

  if (sidebarLogo) {
    sidebarLogo.addEventListener("click", () => {
      if (window.innerWidth <= 768) {
        closeSidebar();
      }
    });
  }

  // ==========================
  // Authentication
  // ==========================
  const user = Storage.requireAuth();
  if (!user) return;

  // Load fresh user from backend
  const freshUser = await Storage.getCurrentUserAsync();
  const currentUser = freshUser || user;

  document.getElementById('welcomeName').textContent =
      currentUser.username || 'Friend';

  // Load contacts and chats
  const [contacts, chats] = await Promise.all([
    Storage.getContactsAsync(currentUser.id),
    Storage.getChatsAsync(currentUser.id)
  ]);

  const memories = Storage.getMemories(currentUser.id);

  // Update Dashboard Stats
  document.getElementById('statContacts').textContent = contacts.length;
  document.getElementById('statChats').textContent = chats.length;
  document.getElementById('statMemories').textContent = memories.length;

  // ==========================
  // Recent Activity
  // ==========================
  const activityList = document.getElementById('recentActivity');

  if (activityList) {

    const activities = [];

    chats.slice(0, 3).forEach(chat => {

      const contact = contacts.find(
          c => String(c.id) === String(chat.contactId)
      );

      activities.push({
        text: contact
            ? `Chat with ${contact.name}`
            : 'Recent chat',

        time: chat.lastMessageTime,

        avatar:
            contact?.avatar ||
            Storage.defaultAvatar(contact?.name || 'U')
      });

    });

    memories.slice(0, 2).forEach(mem => {

      activities.push({
        text: `Saved memory from ${mem.contactName}`,
        time: mem.timestamp,
        avatar: Storage.defaultAvatar(mem.contactName)
      });

    });

    if (activities.length === 0) {

      activityList.innerHTML =
          '<div class="empty-state"><p>No recent activity yet. Start by adding contacts!</p></div>';

    } else {

      activityList.innerHTML = activities.map(a => `
        <div class="activity-item">
          <img src="${a.avatar}" class="avatar avatar-sm">
          <span class="activity-text">${a.text}</span>
          <span class="activity-time">
            ${Storage.formatRelative(a.time)}
          </span>
        </div>
      `).join('');

    }

  }

  // ==========================
  // Stat Card Navigation
  // ==========================
  document.querySelectorAll('.stat-card').forEach(card => {

    card.addEventListener('click', () => {

      const link = card.dataset.link;

      if (link) {
        window.location.href = link;
      }

    });

  });

});