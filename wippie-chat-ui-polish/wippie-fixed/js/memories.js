/**
 * Wippie Chat - Memories Module
 */

const Memories = {
  user: null,
  memories: [],
  activeTab: 'all',

  init() {
    this.user = Sidebar.init('memories');
    if (!this.user) return;

    this.memories = Storage.getMemories(this.user.id);
    this.bindEvents();
    this.render();
  },

  bindEvents() {
    document.querySelectorAll('.memory-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.memory-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeTab = tab.dataset.tab;
        this.render();
      });
    });

    document.getElementById('searchMemories')?.addEventListener('input', (e) => {
      this.render(e.target.value.toLowerCase());
    });
  },

  getFiltered(search = '') {
    let filtered = [...this.memories];

    if (this.activeTab === 'pinned') filtered = filtered.filter(m => m.pinned);
    if (this.activeTab === 'favorite') filtered = filtered.filter(m => m.favorite);
    if (this.activeTab === 'recent') {
      filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      filtered = filtered.slice(0, 10);
    }

    if (search) {
      filtered = filtered.filter(m =>
        m.text.toLowerCase().includes(search) ||
        m.contactName.toLowerCase().includes(search)
      );
    }

    return filtered;
  },

  render(search = '') {
    const grid = document.getElementById('memoriesGrid');
    const filtered = this.getFiltered(search);

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state glass-card empty-state-full">
          <i data-lucide="bookmark"></i>
          <h3>No memories yet</h3>
          <p>Save messages from chat rooms to build your memory collection!</p>
        </div>`;
    } else {
      grid.innerHTML = filtered.map(m => `
        <div class="memory-card glass-card ${m.pinned ? 'pinned' : ''} ${m.favorite ? 'favorite' : ''}">
          <div class="memory-card-header">
            <span class="memory-contact">${m.contactName}</span>
            <div class="memory-badges">
              ${m.pinned ? '<span class="memory-badge">Pinned</span>' : ''}
              ${m.favorite ? '<span class="memory-badge">Favorite</span>' : ''}
            </div>
          </div>
          <p class="memory-text">${m.text}</p>
          <div class="memory-footer">
            <span>${Storage.formatRelative(m.timestamp)}</span>
            <div class="memory-actions">
              <button class="btn-icon" onclick="Memories.togglePin('${m.id}')" title="Pin">
                <i data-lucide="pin"></i>
              </button>
              <button class="btn-icon" onclick="Memories.toggleFavorite('${m.id}')" title="Favorite">
                <i data-lucide="heart"></i>
              </button>
              <button class="btn-icon" onclick="Memories.deleteMemory('${m.id}')" title="Delete">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        </div>
      `).join('');
    }

    lucide.createIcons();
  },

  togglePin(id) {
    const mem = this.memories.find(m => m.id === id);
    if (mem) {
      mem.pinned = !mem.pinned;
      Storage.saveMemories(this.user.id, this.memories);
      this.render();
    }
  },

  toggleFavorite(id) {
    const mem = this.memories.find(m => m.id === id);
    if (mem) {
      mem.favorite = !mem.favorite;
      Storage.saveMemories(this.user.id, this.memories);
      this.render();
    }
  },

  deleteMemory(id) {
    if (!confirm('Delete this memory?')) return;
    this.memories = this.memories.filter(m => m.id !== id);
    Storage.saveMemories(this.user.id, this.memories);
    Auth.toast('Memory deleted', 'info');
    this.render();
  }
};

document.addEventListener('DOMContentLoaded', () => Memories.init());
