/**
 * Wippie Chat - Authentication Module
 * Handles signup, login, and profile creation
 */

const Auth = {
  /** Show toast notification */
  toast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  },

  /** Validate email format */
  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  /** Calculate password strength */
  getPasswordStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    const levels = ['weak', 'fair', 'good', 'strong'];
    return { level: levels[Math.min(score, 3)], score };
  },

  /** Update password strength UI */
  updateStrengthIndicator(password) {
    const fill = document.getElementById('strengthFill');
    const text = document.getElementById('strengthText');
    if (!fill || !text) return;
    const { level } = this.getPasswordStrength(password);
    fill.className = 'strength-fill ' + level;
    const labels = { weak: 'Weak', fair: 'Fair', good: 'Good', strong: 'Strong' };
    text.textContent = password ? labels[level] : '';
  },

  /** Initialize signup page */
  initSignup() {
    const form = document.getElementById('signupForm');
    const passwordInput = document.getElementById('password');

    passwordInput?.addEventListener('input', (e) => {
      this.updateStrengthIndicator(e.target.value);
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.handleSignup(form);
    });

    document.querySelectorAll('.social-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.toast('Social login is a demo feature. Please use email signup.', 'info');
      });
    });
  },

  /** Handle signup form submission */
  async handleSignup(form) {
    const username = form.username.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    form.querySelectorAll('.form-error').forEach(el => el.remove());
    form.querySelectorAll('.form-input.error').forEach(el => el.classList.remove('error'));

    let valid = true;

    if (username.length < 3) {
      this.showFieldError(form.username, 'Username must be at least 3 characters');
      valid = false;
    }
    if (!this.isValidEmail(email)) {
      this.showFieldError(form.email, 'Please enter a valid email');
      valid = false;
    }
    if (password.length < 6) {
      this.showFieldError(form.password, 'Password must be at least 6 characters');
      valid = false;
    }
    if (password !== confirmPassword) {
      this.showFieldError(form.confirmPassword, 'Passwords do not match');
      valid = false;
    }

    if (!valid) return;

    const result = await Storage.registerUser({ username, email, password });
    if (!result.success) {
      this.toast(result.error, 'error');
      return;
    }

    this.toast('Account created successfully! Redirecting to login...', 'success');
    setTimeout(() => { window.location.href = 'login.html'; }, 2000);
  },

  /** Initialize login page */
  async initLogin() {
    const remember = Storage.getRememberMe();
    if (remember) {
      const result = await Storage.loginUser(remember.email, remember.password);
      if (result.success) {
        Storage.setSession(result.user.id);
        this.redirectAfterLogin(result.user);
        return;
      }
    }

    const form = document.getElementById('loginForm');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.handleLogin(form);
    });

    document.querySelectorAll('.social-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.toast('Social login is a demo feature. Please use email login.', 'info');
      });
    });
  },

  /** Handle login form submission */
  async handleLogin(form) {
    const email = form.email.value.trim();
    const password = form.password.value;
    const rememberMe = form.rememberMe?.checked;

    form.querySelectorAll('.form-error').forEach(el => el.remove());

    if (!this.isValidEmail(email)) {
      this.showFieldError(form.email, 'Please enter a valid email');
      return;
    }

    const result = await Storage.loginUser(email, password);
    if (!result.success) {
      this.toast(result.error, 'error');
      return;
    }

    Storage.setSession(result.user.id);

    if (rememberMe) {
      Storage.setRememberMe({ email, password });
    } else {
      Storage.setRememberMe(null);
    }

    this.toast('Welcome back!', 'success');
    setTimeout(() => this.redirectAfterLogin(result.user), 1000);
  },

  /** Redirect based on profile completion */
  redirectAfterLogin(user) {
    if (!user.profileComplete) {
      window.location.href = 'create-profile.html';
    } else {
      window.location.href = 'dashboard.html';
    }
  },

  /** Initialize create profile page */
  async initCreateProfile() {
    const user = Storage.requireAuth();
    if (!user) return;

    const form = document.getElementById('createProfileForm');
    const avatarPreview = document.getElementById('avatarPreview');
    const avatarInput = document.getElementById('avatarInput');
    const bioInput = document.getElementById('bio');
    const bioCounter = document.getElementById('bioCounter');

    if (avatarPreview) {
      avatarPreview.src = user.avatar || Storage.defaultAvatar(user.username);
    }
    if (form.username) form.username.value = user.username;

    avatarInput?.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) {
        const dataUrl = await Storage.readFileAsDataURL(file);
        avatarPreview.src = dataUrl;
      }
    });

    bioInput?.addEventListener('input', () => {
      const lines = bioInput.value.split('\n');
      if (lines.length > 3) {
        bioInput.value = lines.slice(0, 3).join('\n');
      }
      if (bioCounter) bioCounter.textContent = `${bioInput.value.split('\n').length}/3 lines`;
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = form.username.value.trim();
      const phone = form.phone.value.trim();
      const bio = form.bio.value.trim();

      if (username.length < 3) {
        this.toast('Username must be at least 3 characters', 'error');
        return;
      }

      let avatar = user.avatar;
      if (avatarInput?.files[0]) {
        avatar = await Storage.readFileAsDataURL(avatarInput.files[0]);
      }

      await Storage.updateUser(user.id, {
        username,
        phone,
        bio,
        avatar,
        profileComplete: true
      });

      this.toast('Profile created! Welcome to Wippie Chat!', 'success');
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 1500);
    });
  },

  /** Show field-level error */
  showFieldError(input, message) {
    input.classList.add('error');
    const error = document.createElement('p');
    error.className = 'form-error';
    error.textContent = message;
    input.parentElement.appendChild(error);
  },

  /** Logout user */
  logout() {
    Storage.clearSession();
    window.location.href = 'login.html';
  }
};

/** Sidebar navigation helper - used across app pages */
const Sidebar = {
  init(activePage) {
    const user = Storage.requireAuth();
    if (!user) return null;

    document.querySelectorAll('.nav-item').forEach(item => {
      if (item.dataset.page === activePage) item.classList.add('active');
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

    const userAvatar = document.getElementById('sidebarUserAvatar');
    const userName = document.getElementById('sidebarUserName');
    if (userAvatar) userAvatar.src = user.avatar || Storage.defaultAvatar(user.username);
    if (userName) userName.textContent = user.username;

    if (typeof lucide !== 'undefined') lucide.createIcons();
    return user;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (typeof lucide !== 'undefined') lucide.createIcons();
  const page = document.body.dataset.page;
  if (page === 'signup') Auth.initSignup();
  if (page === 'login') Auth.initLogin();
  if (page === 'create-profile') Auth.initCreateProfile();
});
