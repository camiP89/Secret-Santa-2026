import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";

import logo from "../assets/secret-santa-logo.png";
import { supabase } from "../lib/supabaseClient";

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState("Family");

  const navigate = useNavigate();

  useEffect(() => {
    async function getProfileName(currentUser: User) {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", currentUser.id)
        .single();

      if (error) {
        console.error("Error loading profile:", error.message);

        setDisplayName(currentUser.email?.split("@")[0] ?? "Family");

        return;
      }

      setDisplayName(data.display_name);
    }

    async function checkUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const currentUser = session?.user ?? null;

      setUser(currentUser);

      if (currentUser) {
        await getProfileName(currentUser);
      } else {
        setDisplayName("Family");
      }
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;

      setUser(currentUser);

      if (currentUser) {
        void getProfileName(currentUser);
      } else {
        setDisplayName("Family");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut({
      scope: "local",
    });

    if (error) {
      console.error("Error logging out:", error.message);
      return;
    }

    setMenuOpen(false);
    setDisplayName("Family");

    navigate("/login");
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

        {/* MOBILE WELCOME */}

        {user && (
          <p className="mx-3 flex-1 text-center text-sm font-bold text-green-900 sm:text-base md:hidden">
            🎄 Welcome, {displayName}
          </p>
        )}

        {/* DESKTOP NAVIGATION */}

        <nav className="hidden items-center gap-5 font-fredoka text-lg md:flex">
          <NavLink to="/" className={desktopLinkClass}>
            Home
          </NavLink>

          <NavLink to="/secret-santa" className={desktopLinkClass}>
            Secret Santa
          </NavLink>

          <NavLink to="/polls" className={desktopLinkClass}>
            Polls
          </NavLink>

          <NavLink to="/polls/archive" className={desktopLinkClass}>
            Polls Archive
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

          {!user && (
            <NavLink to="/login" className={desktopLinkClass}>
              Login
            </NavLink>
          )}

          {user && (
            <>
              <span className="ml-2 text-sm font-bold text-green-900">
                🎄 Welcome, {displayName}
              </span>

              <NavLink
                to="/change-password"
                className="rounded-xl border-2 border-green-900 px-3 py-2 text-sm font-bold text-green-900 transition hover:bg-green-50"
              >
                🔐 Password
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl bg-red-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-800"
              >
                Logout
              </button>
            </>
          )}
        </nav>

        {/* MOBILE BURGER BUTTON */}

        <button
          type="button"
          onClick={() => setMenuOpen((previousMenuOpen) => !previousMenuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="flex h-12 w-12 flex-shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-red-900 bg-white transition hover:bg-red-50 md:hidden"
        >
          <span
            className={`h-0.5 w-6 bg-red-900 transition duration-300 ${
              menuOpen ? "translate-y-2 rotate-45" : ""
            }`}
          />

          <span
            className={`h-0.5 w-6 bg-red-900 transition duration-300 ${
              menuOpen ? "opacity-0" : ""
            }`}
          />

          <span
            className={`h-0.5 w-6 bg-red-900 transition duration-300 ${
              menuOpen ? "-translate-y-2 -rotate-45" : ""
            }`}
          />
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
              to="/polls/archive"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
              🗄️ Polls Archive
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

            {!user && (
              <NavLink
                to="/login"
                onClick={closeMenu}
                className={mobileLinkClass}
              >
                👤 Login
              </NavLink>
            )}

            {user && (
              <>
                <NavLink
                  to="/change-password"
                  onClick={closeMenu}
                  className={mobileLinkClass}
                >
                  🔐 Change Password
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 rounded-xl bg-red-900 px-4 py-3 text-left text-lg font-semibold text-white transition hover:bg-red-800"
                >
                  🚪 Logout
                </button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export default Header;
