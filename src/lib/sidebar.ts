export type SidebarMode = 'expanded' | 'collapsed' | 'hidden' | 'bottom';

const MODE_KEY = 'sidebar-mode';
const LAST_VISIBLE_KEY = 'sidebar-mode-last-visible';

const isSidebarMode = (value: string | null): value is SidebarMode =>
  value === 'expanded' || value === 'collapsed' || value === 'hidden' || value === 'bottom';

const isSidebarVisibleMode = (mode: SidebarMode): boolean =>
  mode === 'expanded' || mode === 'collapsed';

/**
 * Default mode when the user has no stored preference.
 * Keep in sync with the inline script in `Layout.astro`.
 */
const getDefaultMode = (): SidebarMode =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
    ? 'hidden'
    : 'expanded';

export const getSidebarMode = (): SidebarMode => {
  if (typeof localStorage === 'undefined') return getDefaultMode();
  const stored = localStorage.getItem(MODE_KEY);
  return isSidebarMode(stored) ? stored : getDefaultMode();
};

export const applySidebarMode = (mode: SidebarMode): void => {
  document.documentElement.dataset.sidebar = mode;
};

export const setSidebarMode = (mode: SidebarMode): void => {
  const current = getSidebarMode();
  if ((mode === 'hidden' || mode === 'bottom') && isSidebarVisibleMode(current)) {
    localStorage.setItem(LAST_VISIBLE_KEY, current);
  }

  localStorage.setItem(MODE_KEY, mode);
  applySidebarMode(mode);
  window.dispatchEvent(
    new CustomEvent<{ mode: SidebarMode }>('sidebar-mode-change', {
      detail: { mode },
    }),
  );
};

/** Toggle between the full sidebar and the icons-only sidebar. */
export const toggleSidebarCollapsed = (): void => {
  setSidebarMode(getSidebarMode() === 'collapsed' ? 'expanded' : 'collapsed');
};

export const hideSidebar = (): void => {
  setSidebarMode('hidden');
};

/** Move the navigation into the footer bar and hide the sidebar. */
export const moveMenuToBottom = (): void => {
  setSidebarMode('bottom');
};

/** Restore the last visible mode (expanded or collapsed). */
export const showSidebar = (): void => {
  const last = localStorage.getItem(LAST_VISIBLE_KEY);
  setSidebarMode(last === 'collapsed' ? 'collapsed' : 'expanded');
};

export const toggleSidebarVisibility = (): void => {
  if (!isSidebarVisibleMode(getSidebarMode())) {
    showSidebar();
  } else {
    hideSidebar();
  }
};

const CONTROLS_BOUND_KEY = '__sidebarControlsBound';
const NAV_BOUND_KEY = '__sidebarNavBound';

/**
 * Bind the sidebar buttons and keep the mode applied across Astro client-side
 * navigations (the `<html>` attribute is reset when the router swaps the page).
 * Safe to call again after navigations.
 */
export const initSidebarControls = (): void => {
  const flags = window as unknown as Record<string, boolean>;

  if (!flags[CONTROLS_BOUND_KEY]) {
    flags[CONTROLS_BOUND_KEY] = true;

    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest<HTMLElement>('[data-sidebar-action]');
      if (!button) return;

      switch (button.dataset.sidebarAction) {
        case 'toggle-collapse':
          toggleSidebarCollapsed();
          break;
        case 'bottom':
          moveMenuToBottom();
          break;
        case 'hide':
          hideSidebar();
          break;
      }
    });
  }

  if (!flags[NAV_BOUND_KEY]) {
    flags[NAV_BOUND_KEY] = true;
    const reapply = () => applySidebarMode(getSidebarMode());
    document.addEventListener('astro:after-swap', reapply);
    document.addEventListener('astro:page-load', reapply);
  }

  applySidebarMode(getSidebarMode());
};
