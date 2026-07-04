/**
 * Wippie Chat - Settings Module
 * Fixed: blocked users loaded from MySQL backend
 */

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'settings') initSettings();
  if (page === 'blocked-users') initBlockedUsers();
});

function initSettings() {
  const user = Sidebar.init('settings');
  if (!user) return;

  const settings = Storage.getSettings(user.id);

  function markActiveThemeOption(theme) {
    document.querySelectorAll('.theme-option').forEach(o => {
      const isActive = o.dataset.theme === theme;
      o.classList.toggle('active', isActive);
      o.setAttribute('aria-checked', String(isActive));
    });
  }

  markActiveThemeOption(settings.theme);

  document.querySelectorAll('.theme-option').forEach(opt => {
    const choose = () => {
      markActiveThemeOption(opt.dataset.theme);
      ThemeManager.setTheme(opt.dataset.theme);
      Auth.toast('Theme updated!', 'success');
    };
    opt.addEventListener('click', choose);
    opt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        choose();
      }
    });
  });

  // --- Custom theme builder ---
  const customBuilder = document.getElementById('customThemeBuilder');
  const customFields = {
    primary: document.getElementById('customPrimary'),
    secondary: document.getElementById('customSecondary'),
    accent: document.getElementById('customAccent'),
    'bg-primary': document.getElementById('customBgPrimary'),
    'bg-secondary': document.getElementById('customBgSecondary'),
    'text-primary': document.getElementById('customTextPrimary')
  };

  // Pre-fill pickers: saved custom theme if present, otherwise the
  // currently active theme's resolved colors, so it's never a blank slate.
  const savedCustom = settings.customTheme || ThemeManager.getActiveVars();
  Object.keys(customFields).forEach(key => {
    const input = customFields[key];
    if (input && savedCustom[key]) input.value = toHex(savedCustom[key]);
  });

  if (settings.theme === 'custom') {
    customBuilder?.setAttribute('open', '');
  }

  document.getElementById('applyCustomThemeBtn')?.addEventListener('click', () => {
    const vars = {};
    Object.keys(customFields).forEach(key => {
      const input = customFields[key];
      if (input) vars[key] = input.value;
    });
    // Derive a couple of dependent shades so hovers/gradients still read well
    vars['primary-dark'] = shade(vars.primary, -12);
    vars['primary-light'] = shade(vars.primary, 18);
    vars['bg-tertiary'] = shade(vars['bg-secondary'], -8);
    vars['bg-glass'] = hexToRgba(vars['bg-secondary'], 0.78);
    vars['bg-glass-strong'] = hexToRgba(vars['bg-secondary'], 0.94);
    vars['bg-sidebar'] = hexToRgba(vars['bg-primary'], 0.92);
    vars['text-secondary'] = shade(vars['text-primary'], -25);
    vars['text-muted'] = shade(vars['text-primary'], -45);
    vars['text-inverse'] = '#ffffff';
    vars['border-color'] = hexToRgba(vars['text-primary'], 0.14);
    vars['shadow-sm'] = '0 1px 3px rgba(0,0,0,0.25)';
    vars['shadow-md'] = '0 4px 16px rgba(0,0,0,0.35)';
    vars['shadow-lg'] = '0 8px 32px rgba(0,0,0,0.45)';
    vars['shadow-glow'] = hexToRgba(vars.primary, 0.3, true);

    markActiveThemeOption(null);
    ThemeManager.setTheme('custom', vars);
    Auth.toast('Custom theme applied!', 'success');
  });

  document.getElementById('resetCustomThemeBtn')?.addEventListener('click', () => {
    const fallback = 'dark';
    customBuilder?.removeAttribute('open');
    markActiveThemeOption(fallback);
    ThemeManager.setTheme(fallback);
    Auth.toast('Custom theme reset', 'info');
  });

  function toHex(v) {
    if (!v) return '#000000';
    if (v.startsWith('#')) return v.length === 4
      ? '#' + [...v.slice(1)].map(c => c + c).join('')
      : v;
    const m = v.match(/\d+/g);
    if (!m) return '#000000';
    return '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('');
  }

  function shade(hex, percent) {
    const h = toHex(hex).replace('#', '');
    const num = parseInt(h, 16);
    let r = (num >> 16) + Math.round(2.55 * percent);
    let g = ((num >> 8) & 0x00ff) + Math.round(2.55 * percent);
    let b = (num & 0x0000ff) + Math.round(2.55 * percent);
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
  }

  function hexToRgba(hex, alpha, glow) {
    const h = toHex(hex).replace('#', '');
    const num = parseInt(h, 16);
    const r = num >> 16, g = (num >> 8) & 0x00ff, b = num & 0x0000ff;
    return glow ? `0 0 24px rgba(${r}, ${g}, ${b}, ${alpha})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  const notifToggle = document.getElementById('notificationsToggle');
  const soundToggle = document.getElementById('soundToggle');
  if (notifToggle) notifToggle.checked = settings.notifications;
  if (soundToggle) soundToggle.checked = settings.sound;

  notifToggle?.addEventListener('change', () => saveSetting(user.id, 'notifications', notifToggle.checked));
  soundToggle?.addEventListener('change', () => saveSetting(user.id, 'sound', soundToggle.checked));

  document.getElementById('profileVisibility')?.addEventListener('change', (e) => {
    saveSetting(user.id, 'profileVisibility', e.target.value);
  });
  document.getElementById('lastSeenVisibility')?.addEventListener('change', (e) => {
    saveSetting(user.id, 'lastSeenVisibility', e.target.value);
  });

  const pv = document.getElementById('profileVisibility');
  const lsv = document.getElementById('lastSeenVisibility');
  if (pv) pv.value = settings.profileVisibility;
  if (lsv) lsv.value = settings.lastSeenVisibility;

  document.getElementById('inviteFriends')?.addEventListener('click', () => {
    const link = window.location.origin + window.location.pathname.replace('settings.html', 'signup.html');
    navigator.clipboard?.writeText(link).then(() => {
      Auth.toast('Invite link copied!', 'success');
    }).catch(() => {
      Auth.toast('Share this link: ' + link, 'info');
    });
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?'))
      Auth.logout();
    window.location.href = "signup.html";
  });
}

function saveSetting(userId, key, value) {
  const settings = Storage.getSettings(userId);
  settings[key] = value;
  Storage.saveSettings(userId, settings);
}

async function initBlockedUsers() {
  const user = Sidebar.init('settings');
  if (!user) return;

  const fresh = await Storage.getCurrentUserAsync();
  const currentUser = fresh || user;

  // Load blocked contacts from MySQL backend
  const blockedRaw = await Storage._get(`/contacts/blocked?userId=${currentUser.id}`);
  let blockedContacts = Array.isArray(blockedRaw) ? blockedRaw.map(c => ({
    id: String(c.id),
    name: c.name || 'Unknown',
    phone: c.phone || '',
    avatar: Storage.defaultAvatar(c.name || 'U')
  })) : [];

  function renderBlocked(search = '') {
    const list = document.getElementById('blockedList');
    let filtered = [...blockedContacts];

    if (search) {
      filtered = filtered.filter(c => c.name.toLowerCase().includes(search));
    }

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state glass-card">
          <i data-lucide="shield-check"></i>
          <h3>No blocked users</h3>
          <p>Users you block will appear here.</p>
        </div>`;
    } else {
      list.innerHTML = filtered.map(c => `
        <div class="blocked-item glass-card">
          <img src="${c.avatar || Storage.defaultAvatar(c.name)}" alt="" class="avatar avatar-sm">
          <div class="blocked-item-info">
            <h4>${c.name}</h4>
            <p>${c.phone || 'No phone'}</p>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="unblockUser('${c.id}')">
            <i data-lucide="unlock"></i> Unblock
          </button>
        </div>
      `).join('');
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  window.unblockUser = async (id) => {
    // PUT /api/contacts/{id}/unblock — sets blocked=false in MySQL
    const result = await Storage.unblockContact(id);
    if (result && result.success !== false) {
      blockedContacts = blockedContacts.filter(c => c.id !== String(id));
      Auth.toast('User unblocked ✅', 'success');
      renderBlocked(document.getElementById('searchBlocked')?.value.toLowerCase() || '');
    } else {
      Auth.toast('Failed to unblock. Backend running?', 'error');
    }
  };

  document.getElementById('searchBlocked')?.addEventListener('input', (e) => {
    renderBlocked(e.target.value.toLowerCase());
  });

  renderBlocked();
}