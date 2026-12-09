import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      );

      if (resetError) {
        setError("Unable to send the reset email. Please try again.");
      } else {
        setMessage(
          "If an account exists for this email, you'll receive a password reset link. Check your inbox and spam folder.",
        );
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-amber-50 px-4 py-12">
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-red-950 to-green-950 px-6 py-10 text-center text-white">
          <div className="text-6xl">🎄</div>
          <h1 className="mt-4 text-3xl font-bold">Forgot Password?</h1>
          <p className="mt-3 text-red-100">
            No worries! Forgetting happens to the best of us.
          </p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit}>
            <label
              htmlFor="recovery-email"
              className="mb-2 block font-bold text-gray-800"
            >
              Email address
            </label>

            <input
              id="recovery-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-gray-900 focus:border-red-800 focus:outline-none"
            />

            {error && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-900"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 font-bold text-white disabled:opacity-60"
            >
              {isLoading ? "Sending..." : "🎁 Send Reset Link"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="font-semibold text-red-900 hover:underline"
            >
              ← Back to Login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default ForgotPassword;
