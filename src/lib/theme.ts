export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'abliroute-theme-v2';
try {
  if (localStorage.getItem(STORAGE_KEY) === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {
  // Keep the light default if storage is unavailable.
}

function syncThemeLabels(): void {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(btn=>{
    const label=isDark?'Gunakan tema terang':'Gunakan tema gelap';
    btn.setAttribute('aria-label',label);
    btn.setAttribute('title',label);
  });
  document.querySelectorAll<HTMLElement>('[data-theme-label]').forEach((el) => {
    el.textContent = isDark ? 'Mode terang' : 'Mode gelap';
  });
}

export function initThemeToggle(onThemeChange: () => void): void {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const root = document.documentElement;
      const next: ThemeMode = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';

      root.classList.add('no-trans');
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors in restricted environments
      }

      syncThemeLabels();
      onThemeChange();

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          root.classList.remove('no-trans');
        });
      });
    });
  });

  syncThemeLabels();
}
