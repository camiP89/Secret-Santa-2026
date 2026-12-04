import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Link } from "react-router-dom";

type FamilyMember = {
  id: string;
  display_name: string;
  can_access_secret_santa: boolean;
  can_manage_secret_santa: boolean;
};

type AssignmentResult = {
  id: string;
  recipient_member_id: string;
  recipient:
    | {
        display_name: string;
      }
    | {
        display_name: string;
      }[]
    | null;
};

function SecretSanta() {
  const [member, setMember] = useState<FamilyMember | null>(null);

  const [recipientName, setRecipientName] = useState<string | null>(null);

  const [isRevealed, setIsRevealed] = useState(false);

  const [isLoading, setIsLoading] = useState(true);

  const [isDrawing, setIsDrawing] = useState(false);

  const [error, setError] = useState("");

  const loadSecretSanta = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error("You need to be logged in.");
      }

      const { data: familyMember, error: memberError } = await supabase
        .from("family_members")
        .select(
          "id, display_name, can_access_secret_santa, can_manage_secret_santa",
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (memberError) {
        throw memberError;
      }

      if (!familyMember) {
        throw new Error("Your family member profile could not be found.");
      }

      setMember(familyMember as FamilyMember);

      const { data: assignment, error: assignmentError } = await supabase
        .from("secret_santa_assignments")
        .select(
          "id, recipient_member_id, recipient:family_members!secret_santa_assignments_recipient_member_id_fkey(display_name)",
        )
        .eq("giver_user_id", user.id)
        .maybeSingle();

      if (assignmentError) {
        throw assignmentError;
      }

      if (!assignment) {
        setRecipientName(null);
        return;
      }

      const typedAssignment = assignment as AssignmentResult;

      const recipient = Array.isArray(typedAssignment.recipient)
        ? typedAssignment.recipient[0]
        : typedAssignment.recipient;

      setRecipientName(recipient?.display_name ?? null);
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while loading Secret Santa.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSecretSanta();
  }, [loadSecretSanta]);

  async function handleCreateDraw() {
    if (!member?.can_manage_secret_santa || isDrawing) {
      return;
    }

    if (recipientName) {
      const confirmed = window.confirm(
        "A Secret Santa draw already exists. Creating a new draw will replace everyone's current assignment. Are you sure?",
      );

      if (!confirmed) {
        return;
      }
    }

    try {
      setIsDrawing(true);
      setError("");

      const { data, error: drawError } = await supabase.rpc(
        "create_secret_santa_draw",
      );

      if (drawError) {
        throw drawError;
      }

      setIsRevealed(false);

      await loadSecretSanta();

      window.alert(`Secret Santa draw created for ${Number(data)} adults.`);
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not create the Secret Santa draw.",
      );
    } finally {
      setIsDrawing(false);
    }
  }

  async function handleResetDraw() {
    const confirmed = window.confirm(
      "Are you sure? This will remove everyone's Secret Santa assignment.",
    );

    if (!confirmed) {
      return;
    }

    try {
      setIsDrawing(true);
      setError("");

      const { error: resetError } = await supabase.rpc(
        "reset_secret_santa_draw",
      );

      if (resetError) {
        throw resetError;
      }

      setRecipientName(null);
      setIsRevealed(false);

      await loadSecretSanta();

      window.alert("Secret Santa has been reset.");
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not reset Secret Santa.",
      );
    } finally {
      setIsDrawing(false);
    }
  }

  function handleReveal() {
    setIsRevealed(true);
  }

  function handleHide() {
    setIsRevealed(false);
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-5xl">🎅</div>

          <h1 className="mt-4 text-3xl font-bold text-gray-900">
            Loading Secret Santa...
          </h1>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-cream px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="absolute -left-24 top-32 h-72 w-72 rounded-full bg-red-200/30 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="absolute -right-24 top-80 h-80 w-80 rounded-full bg-green-200/30 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-red-950 via-red-900 to-red-800 px-6 py-12 text-center text-white shadow-2xl sm:px-10">
          <div className="mb-4 text-5xl">🎅</div>

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Christmas 2026
          </p>

          <h1 className="text-4xl font-bold sm:text-5xl md:text-6xl">
            Secret Santa
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-red-100 sm:text-lg">
            Your Secret Santa assignment is private to your account. Nobody else
            can open your result.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm font-semibold">
            <span className="rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              🎁 One person each
            </span>

            <span className="rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              🔐 Private assignment
            </span>

            <span className="rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              🤫 Keep it secret
            </span>
          </div>
        </section>

        <section className="mx-auto -mt-5 max-w-4xl rounded-2xl bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-800">
              Welcome
            </p>

            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              {member?.display_name}
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-gray-600">
              When the draw has been created, you can reveal your own Secret
              Santa person below.
            </p>
          </div>
        </section>

        <div className="mt-8 text-center">
          <Link
            to="/secret-santa/gift-ideas"
            className="inline-block rounded-full bg-green-900 px-7 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-green-800"
          >
            🎁 Add or view gift ideas
          </Link>
        </div>

        {member?.can_manage_secret_santa && (
          <section className="mx-auto mt-10 max-w-2xl rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center shadow-md">
            <div className="text-4xl">✨</div>

            <h2 className="mt-3 text-2xl font-bold text-gray-900">
              Secret Santa manager
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-gray-600">
              You can create the family Secret Santa draw here. If a draw
              already exists, creating a new one will replace everyone's current
              person.
            </p>

            <button
              type="button"
              onClick={() => void handleCreateDraw()}
              disabled={isDrawing}
              className="mt-6 rounded-full bg-gradient-to-r from-red-900 to-red-700 px-7 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDrawing
                ? "Creating draw..."
                : recipientName
                  ? "🎄 Create a new draw"
                  : "🎄 Create Secret Santa draw"}
            </button>

            <button
              type="button"
              onClick={() => void handleResetDraw()}
              disabled={isDrawing || !recipientName}
              className="mt-3 rounded-full border border-red-300 bg-white px-7 py-3 font-bold text-red-800 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              🔄 Reset Secret Santa
            </button>
          </section>
        )}

        <section className="mx-auto mt-12 max-w-2xl">
          {!recipientName ? (
            <div className="rounded-3xl border-2 border-dashed border-green-200 bg-white/70 p-10 text-center shadow-sm">
              <div className="text-5xl">🎁</div>

              <h2 className="mt-4 text-2xl font-bold text-gray-900">
                The draw has not been created yet
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-gray-600">
                Once the Secret Santa draw is ready, your private assignment
                will appear here.
              </p>
            </div>
          ) : !isRevealed ? (
            <div className="rounded-3xl bg-white p-8 text-center shadow-xl sm:p-10">
              <div className="text-5xl">🔒</div>

              <p className="mt-4 text-sm font-black uppercase tracking-[0.25em] text-red-800">
                Top Secret
              </p>

              <h2 className="mt-3 text-3xl font-bold text-gray-900">
                Your assignment is ready
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-gray-600">
                Make sure nobody else is looking before you reveal your person.
              </p>

              <button
                type="button"
                onClick={handleReveal}
                className="mt-7 rounded-full bg-gradient-to-r from-green-900 to-green-700 px-8 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                🎁 Reveal my person
              </button>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-950 to-red-800 p-1 shadow-2xl">
              <div className="rounded-[22px] border border-white/20 bg-red-950 px-6 py-10 text-center text-white sm:px-10">
                <div className="text-5xl">🎁</div>

                <p className="mt-5 text-sm font-bold uppercase tracking-[0.25em] text-amber-300">
                  Top Secret
                </p>

                <h2 className="mt-3 text-3xl font-bold">
                  {member?.display_name}
                </h2>

                <p className="mt-3 text-lg text-red-100">
                  You are Secret Santa for...
                </p>

                <div className="my-7 rounded-2xl bg-white px-5 py-6 text-red-950 shadow-inner">
                  <p className="text-3xl font-bold sm:text-4xl">
                    🎄 {recipientName} 🎄
                  </p>
                </div>

                <p className="text-sm text-red-100">
                  Remember — don't tell anyone. 🤫
                </p>

                <button
                  type="button"
                  onClick={handleHide}
                  className="mt-7 rounded-full bg-white px-7 py-3 font-bold text-red-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-50"
                >
                  Hide my result 🔒
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="mx-auto mt-12 max-w-3xl rounded-3xl bg-white p-6 text-center shadow-md sm:p-8">
          <div className="text-4xl">🎄</div>

          <h2 className="mt-3 text-2xl font-bold text-gray-900">
            How it works
          </h2>

          <div className="mt-6 grid gap-5 text-left sm:grid-cols-3">
            <div className="rounded-2xl bg-red-50 p-5">
              <div className="text-2xl">1️⃣</div>

              <h3 className="mt-2 font-bold text-red-950">Log in</h3>

              <p className="mt-1 text-sm text-gray-600">
                Use your own account so the app knows who you are.
              </p>
            </div>

            <div className="rounded-2xl bg-green-50 p-5">
              <div className="text-2xl">2️⃣</div>

              <h3 className="mt-2 font-bold text-green-950">Reveal</h3>

              <p className="mt-1 text-sm text-gray-600">
                Only your own Secret Santa assignment can be revealed.
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50 p-5">
              <div className="text-2xl">3️⃣</div>

              <h3 className="mt-2 font-bold text-amber-900">Keep it secret</h3>

              <p className="mt-1 text-sm text-gray-600">
                Hide your result again after checking who you are buying for.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default SecretSanta;
