import { Link } from "react-router-dom";
import logo from "../assets/secret-santa-logo.png";

function Footer() {
  return (
    <footer className="border-t-4 border-gold bg-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-6">
        <Link to="/">
          <img
            src={logo}
            alt="Secret Santa 2026"
            className="h-20 w-auto"
          />
        </Link>

        <nav className="mt-4 flex gap-6">
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/secret-santa">Secret Santa</Link>
        </nav>

        <p className="mt-4">
          &copy; {new Date().getFullYear()} Secret Santa 2026
        </p>
      </div>
    </footer>
  );
}

export default Footer;