/**
 * Wippie Chat - Contacts Module
 * Fixed: block saves to backend + removed from UI permanently
 */

const Contacts = {
  user: null,
  contacts: [],
  editingId: null,

  _saveAvatarLocally(contactId, avatar) {
    try {
      const all = JSON.parse(localStorage.getItem('wippie_avatars') || '{}');
      all[contactId] = avatar;
      localStorage.setItem('wippie_avatars', JSON.stringify(all));
    } catch(e) {}
  },


  _getAvatarLocally(contactId) {
    try {
      const all = JSON.parse(localStorage.getItem('wippie_avatars') || '{}');
      return all[String(contactId)] || '';
    } catch(e) { return ''; }
  },

  async init() {
    this.user = Storage.requireAuth();
    if (!this.user) return;

    const fresh = await Storage.getCurrentUserAsync();
    if (fresh) this.user = fresh;

    // Load ONLY unblocked contacts from backend
    // GET /api/contacts?userId=X returns only blocked=false contacts
    const backendContacts = await Storage.getContactsAsync(this.user.id);

    this.contacts = backendContacts.map(c => ({
      ...c,
      id: String(c.id),
      avatar: this._getAvatarLocally(c.id) || Storage.defaultAvatar(c.name)
    }));

    this.renderContacts();
    this.bindEvents();
    this.initMobileMenu();
  },

  bindEvents() {
    document.getElementById('contactForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.saveContact();
    });

    document.getElementById('contactAvatarInput')?.addEventListener('change', async (e) => {
      const preview = document.getElementById('contactAvatarPreview');
      if (e.target.files[0] && preview) {
        preview.src = await Storage.readFileAsDataURL(e.target.files[0]);
        preview.classList.remove('contact-avatar-preview-hidden');
      }
    });

    document.getElementById('searchContacts')?.addEventListener('input', (e) => {
      this.renderContacts(e.target.value.toLowerCase());
    });

    document.getElementById('cancelEdit')?.addEventListener('click', () => {
      this.resetForm();
    });
  },

  async saveContact() {
    const form = document.getElementById('contactForm');
    const name = form.name.value.trim();
    const phone = form.phone.value.trim();
    const avatarInput = document.getElementById('contactAvatarInput');

    if (!name) {
      Auth.toast('Please enter a friend name', 'error');
      return;
    }

    let avatar = '';
    if (avatarInput?.files[0]) {
      avatar = await Storage.readFileAsDataURL(avatarInput.files[0]);
    }

    if (this.editingId) {
      const idx = this.contacts.findIndex(c => c.id === String(this.editingId));
      if (idx !== -1) {
        const finalAvatar = avatar || this.contacts[idx].avatar;
        this.contacts[idx] = { ...this.contacts[idx], name, phone, avatar: finalAvatar };
        this._saveAvatarLocally(this.editingId, finalAvatar);
      }
      Auth.toast('Contact updated!', 'success');
    } else {
      const saved = await Storage.addContact(this.user.id, { name, phone, avatar: '' });

      if (saved && saved.id) {
        const finalAvatar = avatar || Storage.defaultAvatar(name);
        this._saveAvatarLocally(String(saved.id), finalAvatar);
        this.contacts.push({ id: String(saved.id), name, phone, avatar: finalAvatar, blocked: false });
        Auth.toast('Contact added!', 'success');
      } else {
        Auth.toast('Failed to add contact. Backend running?', 'error');
        return;
      }
    }

    this.resetForm();
    this.renderContacts();
  },

  resetForm() {
    const form = document.getElementById('contactForm');
    form?.reset();
    this.editingId = null;
    const formTitle = document.getElementById('formTitle');
    const submitBtn = document.getElementById('submitBtn');
    const cancelEdit = document.getElementById('cancelEdit');
    if (formTitle) formTitle.textContent = 'Add Contact';
    if (submitBtn) submitBtn.textContent = 'Add Contact';
    if (cancelEdit) cancelEdit.classList.add('hidden');
    const preview = document.getElementById('contactAvatarPreview');
    if (preview) preview.classList.add('contact-avatar-preview-hidden');
  },

  editContact(id) {
    const contact = this.contacts.find(c => c.id === String(id));
    if (!contact) return;

    this.editingId = id;
    const form = document.getElementById('contactForm');
    form.name.value = contact.name;
    form.phone.value = contact.phone || '';
    document.getElementById('formTitle').textContent = 'Edit Contact';
    document.getElementById('submitBtn').textContent = 'Save Changes';
    document.getElementById('cancelEdit').classList.remove('hidden');

    const preview = document.getElementById('contactAvatarPreview');
    if (preview) {
      preview.src = contact.avatar || Storage.defaultAvatar(contact.name);
      preview.classList.remove('contact-avatar-preview-hidden');
    }
  },

  async deleteContact(id) {
    if (!confirm('Delete this contact?')) return;
    const result = await Storage.deleteContact(id);
    if (result && result.success !== false) {
      this.contacts = this.contacts.filter(c => c.id !== String(id));
      Auth.toast('Contact deleted', 'info');
      this.renderContacts();
    } else {
      Auth.toast('Failed to delete. Backend running?', 'error');
    }
  },

  async blockContact(id) {
    const contact = this.contacts.find(c => c.id === String(id));
    if (!contact || !confirm(`Block ${contact.name}? They will be moved to Blocked list.`)) return;

    // PUT /api/contacts/{id}/block — sets blocked=true in MySQL
    const result = await Storage.blockContact(id);
    if (result && result.success !== false) {
      // Remove from active contacts list immediately
      this.contacts = this.contacts.filter(c => c.id !== String(id));
      Auth.toast(`${contact.name} blocked ✅`, 'success');
      this.renderContacts();
    } else {
      Auth.toast('Failed to block. Backend running?', 'error');
    }
  },

  openChat(id) {
    window.location.href = `chat-room.html?contact=${id}`;
  },

  renderContacts(search = '') {
    const grid = document.getElementById('contactsGrid');
    if (!grid) return;

    let filtered = [...this.contacts];

    if (search) {
      filtered = filtered.filter(c =>
          c.name.toLowerCase().includes(search) ||
          (c.phone && c.phone.includes(search))
      );
    }
    filtered.sort((a, b) => a.name.localeCompare(b.name));

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state glass-card empty-state-full">
          <h3>No contacts found</h3>
          <p>${search ? 'No contacts match your search.' : 'Add friends using the form to start chatting!'}</p>
        </div>`;
      if (window.lucide) lucide.createIcons();
      return;
    }

    grid.innerHTML = filtered.map(c => `
      <div class="contact-card glass-card">
        <div class="contact-card-header">
          <div class="avatar-wrapper">
            <img src="${c.avatar || Storage.defaultAvatar(c.name)}" alt="${c.name}" class="avatar">
          </div>
          <div class="contact-info">
            <h4>${c.name}</h4>
            <p>${c.phone || 'No phone'}</p>
          </div>
        </div>
        <div class="contact-actions">
          <button class="btn btn-primary btn-sm" onclick="Contacts.openChat('${c.id}')">Chat</button>
          <button class="btn btn-secondary btn-sm" onclick="Contacts.editContact('${c.id}')">Edit</button>
          <button class="btn btn-secondary btn-sm" onclick="Contacts.blockContact('${c.id}')">Block</button>
          <button class="btn btn-danger btn-sm" onclick="Contacts.deleteContact('${c.id}')">Delete</button>
        </div>
      </div>
    `).join('');

    if (window.lucide) lucide.createIcons();
  },
  initMobileMenu() {

    const menuBtn = document.getElementById("mobileMenuBtn");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");

    if (!menuBtn || !sidebar || !overlay) return;

    menuBtn.addEventListener("click", () => {
      sidebar.classList.toggle("active");
      overlay.classList.toggle("active");
    });

    overlay.addEventListener("click", () => {
      sidebar.classList.remove("active");
      overlay.classList.remove("active");
    });
  }
};


document.addEventListener('DOMContentLoaded', () => Contacts.init());