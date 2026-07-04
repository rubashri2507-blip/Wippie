/**
 * Wippie Chat - Profile Module
 * Fixed: contact count from MySQL backend
 */

document.addEventListener('DOMContentLoaded', async () => {
  const page = document.body.dataset.page;
  if (page === 'profile') await initProfile();
  if (page === 'edit-profile') await initEditProfile();
});

async function initProfile() {
  const user = Storage.requireAuth();
  if (!user) return;

  // Fresh user data from backend
  const freshUser = await Storage.getCurrentUserAsync();
  const currentUser = freshUser || user;

  // Update sidebar
  const sidebarName = document.getElementById('sidebarUserName');
  const sidebarAvatar = document.getElementById('sidebarUserAvatar');
  if (sidebarName) sidebarName.textContent = currentUser.username || '';
  if (sidebarAvatar) sidebarAvatar.src = currentUser.avatar || Storage.defaultAvatar(currentUser.username || 'U');

  document.getElementById('profileAvatar').src = currentUser.avatar || Storage.defaultAvatar(currentUser.username);
  document.getElementById('profileName').textContent = currentUser.username || 'User';
  document.getElementById('profilePhone').textContent = currentUser.phone || 'Not set';
  document.getElementById('profileBio').textContent = currentUser.bio || 'No bio yet';
  document.getElementById('profileJoinDate').textContent = Storage.formatDate(currentUser.joinDate);

  // Load contacts from MySQL — correct count
  const contacts = await Storage.getContactsAsync(currentUser.id);
  document.getElementById('profileContactCount').textContent = contacts.length;

  // Nav highlight
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.dataset.page === 'profile') item.classList.add('active');
  });

  // Sidebar mobile toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  menuBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('active');
  });
  overlay?.addEventListener('click', () => {
    sidebar?.classList.remove('open');
    overlay?.classList.remove('active');
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function initEditProfile() {
  const user = Storage.requireAuth();
  if (!user) return;

  const freshUser = await Storage.getCurrentUserAsync();
  const currentUser = freshUser || user;

  const form = document.getElementById('editProfileForm');
  const avatarPreview = document.getElementById('avatarPreview');
  const avatarInput = document.getElementById('avatarInput');
  const bioInput = document.getElementById('bio');
  const bioCounter = document.getElementById('bioCounter');

  avatarPreview.src = currentUser.avatar || Storage.defaultAvatar(currentUser.username);
  form.username.value = currentUser.username || '';
  form.phone.value = currentUser.phone || '';
  form.bio.value = currentUser.bio || '';

  avatarInput?.addEventListener('change', async (e) => {
    if (e.target.files[0]) {
      avatarPreview.src = await Storage.readFileAsDataURL(e.target.files[0]);
    }
  });

  bioInput?.addEventListener('input', () => {
    const lines = bioInput.value.split('\n');
    if (lines.length > 3) bioInput.value = lines.slice(0, 3).join('\n');
    if (bioCounter) bioCounter.textContent = `${bioInput.value.split('\n').length}/3 lines`;
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = form.username.value.trim();
    const phone = form.phone.value.trim();
    const bio = form.bio.value.trim();

    if (username.length < 3) {
      Auth.toast('Username must be at least 3 characters', 'error');
      return;
    }

    let avatar = currentUser.avatar;
    if (avatarInput?.files[0]) {
      avatar = await Storage.readFileAsDataURL(avatarInput.files[0]);
    }

    await Storage.updateUser(currentUser.id, { username, phone, bio, avatar });
    Auth.toast('Profile updated!', 'success');
    setTimeout(() => { window.location.href = 'profile.html'; }, 1000);
  });

  // Nav + sidebar
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.dataset.page === 'profile') item.classList.add('active');
  });
  const menuBtn = document.getElementById('mobileMenuBtn');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  menuBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('active');
  });
  overlay?.addEventListener('click', () => {
    sidebar?.classList.remove('open');
    overlay?.classList.remove('active');
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}
