import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    setIsLoading(true);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (loginError) {
      setError("Email or password is incorrect.");
      setIsLoading(false);
      return;
    }

    setIsLoading(false);
    navigate("/");
  }

  return (
    <main className="min-h-[calc(100vh-80px)] bg-amber-50 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-center">
        <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
          {/* HEADER */}
          <div className="bg-gradient-to-br from-red-950 via-red-900 to-green-950 px-6 py-10 text-center text-white">
            <div className="text-6xl">🎄</div>

            <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
              Secret Santa 2026
            </p>

            <h1 className="mt-3 text-4xl font-bold">Family Login</h1>

            <p className="mx-auto mt-3 max-w-sm text-red-100">
              Sign in to enter our private Christmas Hub.
            </p>
          </div>

          {/* FORM */}
          <div className="p-6 sm:p-8">
            <form onSubmit={handleSubmit}>
              {/* EMAIL */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block font-bold text-gray-800"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 outline-none transition focus:border-red-800 focus:bg-white"
                />
              </div>

              {/* PASSWORD */}
              <div className="mt-6">
                <label
                  htmlFor="password"
                  className="mb-2 block font-bold text-gray-800"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 pr-20 text-gray-900 outline-none transition focus:border-red-800 focus:bg-white"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm font-semibold text-gray-500 transition hover:text-red-900"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* FORGOT PASSWORD */}
              <div className="mt-3 text-right">
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-red-900 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              {/* ERROR */}
              {error && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
                  {error}
                </div>
              )}

              {/* SIGN IN */}
              <button
                type="submit"
                disabled={isLoading}
                className="mt-7 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "Signing in..." : "🎅 Sign In"}
              </button>
            </form>

            {/* INFO */}
            <div className="mt-7 rounded-2xl bg-green-50 p-4 text-center">
              <p className="font-bold text-green-900">
                🔒 Private family access
              </p>

              <p className="mt-1 text-sm text-gray-600">
                Accounts are created for approved family members only.
              </p>
            </div>

            {/* HOME LINK - TEMPORARY */}
            <div className="mt-6 text-center">
              <Link
                to="/"
                className="text-sm font-semibold text-red-900 transition hover:text-green-800"
              >
                ← Back to Christmas Hub
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Login;
