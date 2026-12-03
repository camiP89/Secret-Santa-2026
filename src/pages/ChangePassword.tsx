import { useState } from "react";
import { Link } from "react-router-dom";

import { supabase } from "../lib/supabaseClient";

function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Please choose a password with at least 8 characters.");
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    setIsLoading(true);

    // Get the currently logged-in user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user?.email) {
      setError("We could not find your account. Please log in again.");
      setIsLoading(false);
      return;
    }

    // Check that the current password is actually correct
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (signInError) {
      setError("Your current password is incorrect.");
      setIsLoading(false);
      return;
    }

    // Current password is correct, so change it
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
      current_password: currentPassword,
    });

    if (updateError) {
      setError(updateError.message);
      setIsLoading(false);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setMessage("Your password has been changed successfully 🎄");

    setIsLoading(false);
  }

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <section className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
          {/* HEADER */}

          <div className="bg-gradient-to-br from-red-950 via-red-900 to-green-950 px-6 py-10 text-center text-white">
            <div className="text-5xl">🔐</div>

            <h1 className="mt-4 text-4xl font-bold">Change Password</h1>

            <p className="mt-3 text-red-100">
              Choose a password that only you know.
            </p>
          </div>

          {/* FORM */}

          <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">
            {/* CURRENT PASSWORD */}

            <div>
              <label
                htmlFor="current-password"
                className="mb-2 block font-bold text-gray-800"
              >
                Current password
              </label>

              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 outline-none transition focus:border-red-800 focus:bg-white"
              />
            </div>

            {/* NEW PASSWORD */}

            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block font-bold text-gray-800"
              >
                New password
              </label>

              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 outline-none transition focus:border-red-800 focus:bg-white"
              />
            </div>

            {/* CONFIRM PASSWORD */}

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block font-bold text-gray-800"
              >
                Confirm new password
              </label>

              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 outline-none transition focus:border-red-800 focus:bg-white"
              />
            </div>

            {/* ERROR */}

            {error && (
              <div className="rounded-xl bg-red-50 p-4 font-semibold text-red-800">
                {error}
              </div>
            )}

            {/* SUCCESS */}

            {message && (
              <div className="rounded-xl bg-green-50 p-4 text-center">
                <p className="font-semibold text-green-900">{message}</p>

                <Link
                  to="/"
                  className="mt-3 inline-block font-bold text-red-900 transition hover:text-green-800"
                >
                  ← Back to Christmas Hub
                </Link>
              </div>
            )}

            {/* BUTTON */}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-2xl bg-red-900 px-6 py-4 text-lg font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Changing password..." : "Change Password"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default ChangePassword;
