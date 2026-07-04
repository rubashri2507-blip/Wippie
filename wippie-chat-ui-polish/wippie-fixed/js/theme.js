

const ThemeManager = {
  PRESET_THEMES: ['light', 'dark', 'oled', 'midnight', 'purple', 'green'],

  // Resolve the user id synchronously from the session, without
  // waiting on the async /users/:id fetch that populates the full
  // cached user object. Settings are keyed by id alone.
  _getUserId() {
    const session = Storage.getSession ? Storage.getSession() : null;
    return session ? session.userId : null;
  },

  init() {
    const uid = this._getUserId();
    const settings = uid ? Storage.getSettings(uid) : { theme: 'system' };
    this.apply(settings.theme || 'system', settings.customTheme);
    this.watchSystem();
    this._enableTransitionsSoon();
  },

  // Avoid transitioning every element on first paint (which can
  // itself look like a flicker). Enable the transition class one
  // frame after load, so only *subsequent* theme switches animate.
  _enableTransitionsSoon() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.add('theme-transitions-ready');
      });
    });
  },

  apply(theme, customVars) {
    const root = document.documentElement;

    if (theme === 'custom' && customVars) {
      root.setAttribute('data-theme', 'custom');
      let css = '';
      for (const k in customVars) css += `--${k}:${customVars[k]};`;
      root.setAttribute('style', css);
    } else {
      // Clear any leftover inline custom-theme variables
      root.removeAttribute('style');
      let resolved = theme;
      if (theme === 'system' || !theme) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        resolved = prefersDark ? 'dark' : 'light';
      }
      root.setAttribute('data-theme', resolved);
    }
    root.setAttribute('data-theme-preference', theme || 'system');
  },

  setTheme(theme, customVars) {
    this.apply(theme, customVars);
    const uid = this._getUserId();
    if (uid) {
      const settings = Storage.getSettings(uid);
      settings.theme = theme;
      if (theme === 'custom' && customVars) {
        settings.customTheme = customVars;
      }
      Storage.saveSettings(uid, settings);
    }
  },

  getTheme() {
    const uid = this._getUserId();
    if (uid) return Storage.getSettings(uid).theme || 'system';
    return document.documentElement.getAttribute('data-theme-preference') || 'system';
  },

  getCustomTheme() {
    const uid = this._getUserId();
    if (!uid) return null;
    return Storage.getSettings(uid).customTheme || null;
  },

  // Reads whatever preset is currently active (resolves 'system'
  // and 'custom' down to real values) so a custom-theme builder
  // can pre-fill its color pickers with sensible defaults.
  getActiveVars() {
    const style = getComputedStyle(document.documentElement);
    const keys = [
      'primary', 'secondary', 'accent',
      'bg-primary', 'bg-secondary', 'bg-tertiary',
      'text-primary', 'text-secondary'
    ];
    const vars = {};
    keys.forEach(k => { vars[k] = style.getPropertyValue(`--${k}`).trim(); });
    return vars;
  },

  watchSystem() {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (this.getTheme() === 'system') this.apply('system');
    });
  }
};

document.addEventListener('DOMContentLoaded', () => ThemeManager.init());
