// Header: burger menu, settings menu (gear) with language, contrast and text size,
// and a small dropdown helper that account.js uses too.

const A11Y_STORAGE_KEYS = {
  contrast: 'a11y_high_contrast',
  fontScale: 'a11y_font_scale',
};

const FONT_SCALE = {
  min: 0.9,
  max: 1.5,
  step: 0.1,
  default: 1,
};

// Must match the breakpoint in style.css
const MOBILE_QUERY = '(max-width: 1100px)';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function readBool(key, fallback = false) {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  return raw === '1';
}

function writeBool(key, value) {
  localStorage.setItem(key, value ? '1' : '0');
}

function readNumber(key, fallback) {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function writeNumber(key, value) {
  localStorage.setItem(key, String(value));
}

function applyContrast(enabled) {
  document.documentElement.classList.toggle('theme-hc', enabled);
}

function applyFontScale(scale) {
  const normalized = clamp(scale, FONT_SCALE.min, FONT_SCALE.max);
  document.documentElement.style.setProperty('--font-scale', String(normalized));
}

// Apply saved settings as early as possible
applyContrast(readBool(A11Y_STORAGE_KEYS.contrast, false));
applyFontScale(readNumber(A11Y_STORAGE_KEYS.fontScale, FONT_SCALE.default));

// ===== Dropdowns in the header =====
// On desktop a toggle button opens a floating panel. In the burger menu (mobile)
// the panels are always shown inline and the toggle buttons are hidden by CSS.
const openDropdowns = new Set();

function closeDropdown(dd, focusButton = false) {
  dd.panel.hidden = true;
  dd.button.setAttribute('aria-expanded', 'false');
  openDropdowns.delete(dd);
  if (focusButton) dd.button.focus();
}

function closeAllDropdowns(except) {
  [...openDropdowns].forEach(dd => { if (dd !== except) closeDropdown(dd); });
}

function makeDropdown(button, panel) {
  const dd = { button, panel };
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panel.id);
  panel.hidden = true;
  button.addEventListener('click', e => {
    e.stopPropagation();
    if (panel.hidden) {
      closeAllDropdowns(dd);
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      openDropdowns.add(dd);
    } else {
      closeDropdown(dd);
    }
  });
  return dd;
}

document.addEventListener('click', e => {
  openDropdowns.forEach(dd => {
    if (!dd.panel.contains(e.target) && !dd.button.contains(e.target)) closeDropdown(dd);
  });
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !openDropdowns.size) return;
  [...openDropdowns].forEach(dd => closeDropdown(dd, true));
});

window.mtbHeader = { makeDropdown, closeAllDropdowns };

// ===== Settings menu =====
const GEAR_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>';

function smallButton({ label, i18nKey, onClick }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'a11y-btn';
  button.textContent = label;
  button.title = label;
  button.setAttribute('aria-label', label);
  if (i18nKey) {
    button.dataset.i18nTitle = i18nKey;
    button.dataset.i18nAriaLabel = i18nKey;
  }
  button.addEventListener('click', onClick);
  return button;
}

function settingRow(labelKey, labelText, control, labelId) {
  const row = document.createElement('div');
  row.className = 'setting-row';
  const label = document.createElement('span');
  label.className = 'setting-label';
  label.dataset.i18n = labelKey;
  label.textContent = labelText;
  if (labelId) label.id = labelId;
  row.append(label, control);
  return row;
}

function ensureSettingsMenu() {
  const navList = document.querySelector('.main-header nav ul');
  if (!navList || navList.querySelector('.nav-settings')) return;

  let contrastEnabled = readBool(A11Y_STORAGE_KEYS.contrast, false);
  let fontScale = readNumber(A11Y_STORAGE_KEYS.fontScale, FONT_SCALE.default);

  const li = document.createElement('li');
  li.className = 'nav-settings';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'icon-btn settings-toggle';
  toggle.innerHTML = GEAR_SVG;
  toggle.title = 'Settings';
  toggle.setAttribute('aria-label', 'Settings');
  toggle.dataset.i18nTitle = 'set.title';
  toggle.dataset.i18nAriaLabel = 'set.title';

  const panel = document.createElement('div');
  panel.className = 'dropdown settings-panel';
  panel.id = 'settings-panel';

  const title = document.createElement('p');
  title.className = 'dropdown-title';
  title.dataset.i18n = 'set.title';
  title.textContent = 'Settings';

  // Language: i18n.js puts its EN/PL buttons into this slot
  const langSlot = document.createElement('div');
  langSlot.className = 'settings-lang';
  const oldLang = navList.querySelector('.lang-switch');
  if (oldLang) {
    const oldLi = oldLang.closest('li');
    langSlot.appendChild(oldLang);
    if (oldLi && !oldLi.children.length) oldLi.remove();
  }

  // Contrast: a switch
  const contrastSwitch = document.createElement('button');
  contrastSwitch.type = 'button';
  contrastSwitch.className = 'switch';
  contrastSwitch.setAttribute('role', 'switch');
  contrastSwitch.setAttribute('aria-labelledby', 'set-contrast-label');
  contrastSwitch.setAttribute('aria-checked', String(contrastEnabled));
  contrastSwitch.innerHTML = '<span class="switch-knob"></span>';
  contrastSwitch.addEventListener('click', () => {
    contrastEnabled = !contrastEnabled;
    writeBool(A11Y_STORAGE_KEYS.contrast, contrastEnabled);
    applyContrast(contrastEnabled);
    contrastSwitch.setAttribute('aria-checked', String(contrastEnabled));
  });

  // Text size
  const sizeGroup = document.createElement('div');
  sizeGroup.className = 'a11y-controls';
  sizeGroup.setAttribute('role', 'group');
  sizeGroup.setAttribute('aria-labelledby', 'set-size-label');
  const setScale = next => {
    fontScale = clamp(Number(next.toFixed(2)), FONT_SCALE.min, FONT_SCALE.max);
    writeNumber(A11Y_STORAGE_KEYS.fontScale, fontScale);
    applyFontScale(fontScale);
  };
  sizeGroup.append(
    smallButton({ label: 'A-', i18nKey: 'a11y.smaller', onClick: () => setScale(fontScale - FONT_SCALE.step) }),
    smallButton({ label: 'A', i18nKey: 'a11y.reset', onClick: () => setScale(FONT_SCALE.default) }),
    smallButton({ label: 'A+', i18nKey: 'a11y.bigger', onClick: () => setScale(fontScale + FONT_SCALE.step) }),
  );

  panel.append(
    title,
    settingRow('set.language', 'Language', langSlot),
    settingRow('set.contrast', 'High contrast', contrastSwitch, 'set-contrast-label'),
    settingRow('set.textSize', 'Text size', sizeGroup, 'set-size-label'),
  );
  li.append(toggle, panel);
  navList.appendChild(li);
  makeDropdown(toggle, panel);
  if (window.i18n) window.i18n.apply(li);
}

// ===== Burger menu =====
function ensureResponsiveNav() {
  const header = document.querySelector('.main-header');
  if (!header) return;

  const nav = header.querySelector('nav.container');
  if (!nav) return;

  const navList = nav.querySelector('ul');
  if (!navList) return;

  if (!navList.id) navList.id = 'site-nav';

  let toggle = nav.querySelector('.nav-toggle');
  if (!toggle) {
    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-toggle';
    toggle.setAttribute('aria-controls', navList.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Toggle navigation menu');
    toggle.dataset.i18nAriaLabel = 'nav.menu';
    if (window.i18n) toggle.setAttribute('aria-label', window.i18n.t('nav.menu'));
    toggle.innerHTML = '<span></span><span></span><span></span>';
    nav.insertBefore(toggle, navList);
  }

  function isMobileLayout() {
    return window.matchMedia(MOBILE_QUERY).matches;
  }

  function setOpen(open) {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  toggle.addEventListener('click', () => {
    setOpen(!header.classList.contains('nav-open'));
  });

  navList.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.closest('a') && isMobileLayout()) setOpen(false);
  });

  window.addEventListener('resize', () => {
    if (!isMobileLayout()) setOpen(false);
    else closeAllDropdowns();
  });

  setOpen(false);
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    ensureResponsiveNav();
    ensureSettingsMenu();
  } catch (err) {
    console.error('Header setup failed', err);
  }
});
