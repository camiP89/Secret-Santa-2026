import { useState } from "react";
import { NavLink } from "react-router-dom";

import logo from "../assets/secret-santa-logo.png";

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  function desktopLinkClass({ isActive }: { isActive: boolean }) {
    return isActive
      ? "font-semibold text-christmas-red underline decoration-gold decoration-2 underline-offset-6"
      : "text-deep-red transition hover:text-pine";
  }

  function mobileLinkClass({ isActive }: { isActive: boolean }) {
    return `rounded-xl px-4 py-3 text-lg font-semibold transition ${
      isActive
        ? "bg-red-50 text-christmas-red"
        : "text-deep-red hover:bg-gray-50"
    }`;
  }

  return (
    <header className="relative z-50 border-b-4 border-gold bg-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        {/* LOGO */}

        <NavLink to="/" onClick={closeMenu}>
          <img
            src={logo}
            alt="Secret Santa 2026"
            className="h-16 w-auto sm:h-20"
          />
        </NavLink>

        {/* DESKTOP NAVIGATION */}

        <nav className="hidden items-center gap-6 font-fredoka text-lg md:flex">
          <NavLink to="/" className={desktopLinkClass}>
            Home
          </NavLink>

          <NavLink to="/secret-santa" className={desktopLinkClass}>
            Secret Santa
          </NavLink>

          <NavLink to="/polls" className={desktopLinkClass}>
            Polls
          </NavLink>

          <NavLink to="/christmas-ideas" className={desktopLinkClass}>
            Christmas Ideas
          </NavLink>

          <NavLink to="/christmas-jokes" className={desktopLinkClass}>
            Jokes
          </NavLink>

          <NavLink to="/about" className={desktopLinkClass}>
            About
          </NavLink>

          <NavLink to="/login" className={desktopLinkClass}>
            Login
          </NavLink>
        </nav>

        {/* MOBILE BURGER BUTTON */}

        <button
          type="button"
          onClick={() => setMenuOpen((previousMenuOpen) => !previousMenuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="flex h-12 w-12 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-red-900 bg-white transition hover:bg-red-50 md:hidden"
        >
          <span
            className={`h-0.5 w-6 bg-red-900 transition duration-300 ${
              menuOpen ? "translate-y-2 rotate-45" : ""
            }`}
          ></span>

          <span
            className={`h-0.5 w-6 bg-red-900 transition duration-300 ${
              menuOpen ? "opacity-0" : ""
            }`}
          ></span>

          <span
            className={`h-0.5 w-6 bg-red-900 transition duration-300 ${
              menuOpen ? "-translate-y-2 -rotate-45" : ""
            }`}
          ></span>
        </button>
      </div>

      {/* MOBILE NAVIGATION */}

      {menuOpen && (
        <nav
          id="mobile-menu"
          className="border-t border-gray-100 bg-white px-4 pb-6 pt-3 shadow-lg md:hidden"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-2 font-fredoka">
            <NavLink to="/" onClick={closeMenu} className={mobileLinkClass}>
              🏠 Home
            </NavLink>

            <NavLink
              to="/secret-santa"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              🎅 Secret Santa
            </NavLink>

            <NavLink
              to="/polls"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              🗳️ Polls
            </NavLink>

            <NavLink
              to="/christmas-ideas"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              ✨ Christmas Ideas
            </NavLink>

            <NavLink
              to="/christmas-jokes"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              😂 Christmas Jokes
            </NavLink>

            <NavLink
              to="/about"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              🎄 About
            </NavLink>

            <NavLink
              to="/login"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              👤 Login
            </NavLink>
          </div>
        </nav>
      )}
    </header>
  );
}

export default Header;
