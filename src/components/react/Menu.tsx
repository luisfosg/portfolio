'use client';

import { useEffect, useState, useCallback } from "react";

import {
  getSidebarMode,
  hideSidebar,
  toggleSidebarVisibility,
  type SidebarMode,
} from "@lib/sidebar";

type Props = {};

const Menu: React.FC<Props> = () => {
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleMenu = useCallback(() => {
    toggleSidebarVisibility();
  }, []);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode(prevState => {
      const newMode = !prevState;
      const theme = newMode ? "dark" : "light";
      document.documentElement.classList.toggle("dark", newMode);
      localStorage.setItem("theme", theme);
      return newMode;
    });
  }, []);

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "light";
    const isDark = storedTheme === "dark";
    setIsDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);

    setIsSidebarVisible(getSidebarMode() !== "hidden" && getSidebarMode() !== "bottom");

    const onSidebarModeChange = (event: Event) => {
      const { mode } = (event as CustomEvent<{ mode: SidebarMode }>).detail;
      setIsSidebarVisible(mode !== "hidden" && mode !== "bottom");
    };

    const closeMenu = () => {
      if (window.innerWidth >= 768) return;
      const mode = getSidebarMode();
      if (mode !== "expanded" && mode !== "collapsed") return;
      hideSidebar();
      setIsSidebarVisible(false);
    };

    window.addEventListener("sidebar-mode-change", onSidebarModeChange);
    window.addEventListener("close-menu", closeMenu);
    return () => {
      window.removeEventListener("sidebar-mode-change", onSidebarModeChange);
      window.removeEventListener("close-menu", closeMenu);
    };
  }, []);

  const handleKeyDown = (action: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  return (
    <section className="flex items-center">
      <div
        onClick={toggleMenu}
        onKeyDown={handleKeyDown(toggleMenu)}
        role="button"
        tabIndex={0}
        aria-label={isSidebarVisible ? "Ocultar menú" : "Mostrar menú"}
        aria-pressed={isSidebarVisible}
        className="hover:bg-white/20 cursor-pointer flex justify-center items-center p-2 rounded-lg transition-colors duration-150"
      >
        <span
          className={`${
            isSidebarVisible
              ? "icon-[solar--menu-dots-circle-bold]"
              : "icon-[solar--menu-dots-circle-linear]"
          } text-white dark:text-white/60 text-2xl`}
          role="img"
          aria-hidden="true"
        />
      </div>

      <div
        onClick={toggleDarkMode}
        onKeyDown={handleKeyDown(toggleDarkMode)}
        role="button"
        tabIndex={0}
        aria-label={isDarkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
        aria-pressed={isDarkMode}
        className="hover:bg-white/20 cursor-pointer flex justify-center items-center p-2 rounded-lg transition-colors duration-150"
      >
        <span
          className={`${
            isDarkMode
              ? "icon-[material-symbols-light--dark-mode]"
              : "icon-[material-symbols-light--dark-mode-outline]"
          } text-white dark:text-white/60 text-2xl`}
          role="img"
          aria-hidden="true"
        />
      </div>
    </section>
  );
};

export default Menu;
