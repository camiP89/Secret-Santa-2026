import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        active &&
        (event === "PASSWORD_RECOVERY" ||
          event === "INITIAL_SESSION" ||
          event === "SIGNED_IN")
      ) {
        setReady(Boolean(session));
      }
    });

    // Also handles an already established recovery session.
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setReady(Boolean(data.session));
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 12) {
      setError("Please use at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      // Return to a clean login state.
      await supabase.auth.signOut();
    } catch {
      setError("Unable to update your password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-amber-50 px-4 py-12">
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-red-950 to-green-950 px-6 py-10 text-center text-white">
          <div className="text-6xl">🔐</div>
          <h1 className="mt-4 text-3xl font-bold">Create a New Password</h1>
          <p className="mt-3 text-red-100">
            Your Christmas account is nearly ready!
          </p>
        </div>

        <div className="p-8">
          {success ? (
            <div className="text-center">
              <p role="status" className="font-bold text-green-800">
                🎄 Password updated successfully!
              </p>
              <Link
                to="/login"
                className="mt-6 inline-block rounded-xl bg-red-900 px-6 py-3 font-bold text-white"
              >
                Back to Login
              </Link>
            </div>
          ) : !ready ? (
            <div className="text-center">
              <p className="text-gray-700">
                Please open a valid password-reset link from your email.
              </p>
              <Link
                to="/forgot-password"
                className="mt-4 inline-block font-semibold text-red-900 underline"
              >
                Request a new link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label
                htmlFor="new-password"
                className="block font-bold text-gray-800"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-gray-900"
              />

              <label
                htmlFor="confirm-password"
                className="mt-5 block font-bold text-gray-800"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-2 w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-gray-900"
              />

              {error && (
                <p role="alert" className="mt-4 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-6 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 font-bold text-white disabled:opacity-60"
              >
                {loading ? "Updating..." : "🎄 Save New Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default ResetPassword;
