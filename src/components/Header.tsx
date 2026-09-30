import { NavLink } from "react-router-dom";

import logo from "../assets/secret-santa-logo.png";

function Header() {
  return (
    <header className="bg-white shadow-md border-b-4 border-gold">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <NavLink to="/">
          <img src={logo} alt="Secret Santa 2026" className="h-20 w-auto" />
        </NavLink>

        <nav className="flex items-center gap-8 font-fredoka text-lg">
          <NavLink
            to="/"
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-christmas-red underline decoration-gold decoration-2 underline-offset-6"
                : "text-deep-red transition hover:text-pine"
            }
          >
            Home
          </NavLink>

          <NavLink
            to="/secret-santa"
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-christmas-red underline decoration-gold decoration-2 underline-offset-6"
                : "text-deep-red transition hover:text-pine"
            }
          >
            Secret Santa
          </NavLink>

          <NavLink
            to="/polls"
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-christmas-red underline decoration-gold decoration-2 underline-offset-6"
                : "text-deep-red transition hover:text-pine"
            }
          >
            Polls
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Header;
