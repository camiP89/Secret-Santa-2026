import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

type FamilyMember = {
  id: string;
  display_name: string;
};

type GiftIdea = {
  id: string;
  idea: string;
  link: string | null;
  created_by_user_id: string;
  created_at: string;
  family_member:
    | {
        display_name: string;
      }
    | {
        display_name: string;
      }[]
    | null;
};

function SecretSantaGiftIdeas() {
  const [idea, setIdea] = useState("");
  const [link, setLink] = useState("");

  const [member, setMember] = useState<FamilyMember | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [ideas, setIdeas] = useState<GiftIdea[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);

  const loadIdeas = useCallback(async () => {
    const { data, error: ideasError } = await supabase
      .from("secret_santa_gift_ideas")
      .select(
        "id, idea, link, created_by_user_id, created_at, family_member:family_members(display_name)",
      )
      .order("created_at", { ascending: false });

    if (ideasError) {
      throw ideasError;
    }

    setIdeas((data ?? []) as GiftIdea[]);
  }, []);

  const loadPage = useCallback(async () => {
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

      setUserId(user.id);

      const { data: familyMember, error: memberError } = await supabase
        .from("family_members")
        .select("id, display_name")
        .eq("user_id", user.id)
        .eq("can_access_secret_santa", true)
        .maybeSingle();

      if (memberError) {
        throw memberError;
      }

      if (!familyMember) {
        throw new Error("You are not a Secret Santa participant.");
      }

      setMember(familyMember as FamilyMember);

      await loadIdeas();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not load gift ideas.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [loadIdeas]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  function startEditing(giftIdea: GiftIdea) {
    if (giftIdea.created_by_user_id !== userId) {
      return;
    }

    setEditingIdeaId(giftIdea.id);
    setIdea(giftIdea.idea);
    setLink(giftIdea.link ?? "");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function cancelEditing() {
    setEditingIdeaId(null);
    setIdea("");
    setLink("");
    setError("");
  }

  async function handleSaveIdea() {
    if (!member || !userId || isSaving) {
      return;
    }

    const cleanedIdea = idea.trim();
    const cleanedLink = link.trim();

    if (!cleanedIdea) {
      window.alert("Please add a gift idea.");
      return;
    }

    try {
      setIsSaving(true);
      setError("");

      if (editingIdeaId) {
        const { error: updateError } = await supabase
          .from("secret_santa_gift_ideas")
          .update({
            idea: cleanedIdea,
            link: cleanedLink || null,
          })
          .eq("id", editingIdeaId)
          .eq("created_by_user_id", userId);

        if (updateError) {
          throw updateError;
        }

        setEditingIdeaId(null);
      } else {
        const { error: insertError } = await supabase
          .from("secret_santa_gift_ideas")
          .insert({
            idea: cleanedIdea,
            link: cleanedLink || null,
            created_by_user_id: userId,
            created_by_member_id: member.id,
          });

        if (insertError) {
          throw insertError;
        }
      }

      setIdea("");
      setLink("");

      await loadIdeas();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : editingIdeaId
            ? "Could not update your gift idea."
            : "Could not add your gift idea.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!userId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this gift idea?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      const { error: deleteError } = await supabase
        .from("secret_santa_gift_ideas")
        .delete()
        .eq("id", id)
        .eq("created_by_user_id", userId);

      if (deleteError) {
        throw deleteError;
      }

      if (editingIdeaId === id) {
        cancelEditing();
      }

      await loadIdeas();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not delete the gift idea.",
      );
    }
  }

  function getName(giftIdea: GiftIdea) {
    const person = Array.isArray(giftIdea.family_member)
      ? giftIdea.family_member[0]
      : giftIdea.family_member;

    return person?.display_name ?? "Secret Santa";
  }

  function getLinkUrl(url: string) {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }

    return `https://${url}`;
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-cream px-4 py-10 text-center">
        <div className="text-5xl">🎁</div>

        <h1 className="mt-4 text-3xl font-bold">Loading gift ideas...</h1>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
            {error}
          </div>
        )}

        <section className="rounded-3xl bg-gradient-to-br from-red-950 via-red-900 to-green-950 px-6 py-12 text-center text-white shadow-2xl">
          <div className="text-5xl">🎁</div>

          <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Secret Santa 2026
          </p>

          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Gift Ideas</h1>

          <p className="mx-auto mt-4 max-w-2xl text-red-100">
            Add a few things you would genuinely like for Christmas. Your name
            will appear beside your ideas so your Secret Santa knows who they
            belong to.
          </p>
        </section>

        <section className="mx-auto -mt-5 max-w-3xl rounded-3xl bg-white p-6 shadow-xl sm:p-8">
          <p className="text-center text-sm font-bold uppercase tracking-[0.2em] text-red-800">
            {editingIdeaId
              ? `Edit gift idea for ${member?.display_name}`
              : `Add an idea for ${member?.display_name}`}
          </p>

          {editingIdeaId && (
            <div className="mt-4 rounded-2xl bg-amber-50 p-3 text-center text-sm font-semibold text-amber-900">
              ✏️ You are editing one of your gift ideas
            </div>
          )}

          <label className="mt-6 block font-bold text-gray-800">
            Gift idea
          </label>

          <input
            type="text"
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            placeholder="e.g. Cosy slippers, perfume, book..."
            className="mt-2 w-full rounded-2xl border-2 border-gray-200 px-4 py-3 outline-none focus:border-red-800"
          />

          <label className="mt-5 block font-bold text-gray-800">
            Link <span className="font-normal text-gray-500">(optional)</span>
          </label>

          <input
            type="text"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Paste a shop or product link"
            className="mt-2 w-full rounded-2xl border-2 border-gray-200 px-4 py-3 outline-none focus:border-red-800"
          />

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleSaveIdea()}
              disabled={isSaving}
              className="flex-1 rounded-2xl bg-red-900 px-6 py-4 font-bold text-white shadow-lg transition hover:bg-red-800 disabled:opacity-50"
            >
              {isSaving
                ? "Saving..."
                : editingIdeaId
                  ? "💾 Save changes"
                  : "🎄 Add my gift idea"}
            </button>

            {editingIdeaId && (
              <button
                type="button"
                onClick={cancelEditing}
                disabled={isSaving}
                className="rounded-2xl border-2 border-gray-300 bg-white px-6 py-4 font-bold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
            )}
          </div>
        </section>

        <section className="mt-14">
          <div className="text-center">
            <h2 className="text-3xl font-bold">Family Gift Ideas</h2>

            <p className="mt-2 text-gray-600">
              Ideas added by everyone taking part in Secret Santa.
            </p>
          </div>

          {ideas.length === 0 ? (
            <div className="mt-8 rounded-3xl border-2 border-dashed border-green-200 bg-white/70 p-10 text-center">
              <div className="text-5xl">🎄</div>

              <p className="mt-4 text-gray-600">
                Nobody has added any gift ideas yet.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {ideas.map((giftIdea) => {
                const canManage = giftIdea.created_by_user_id === userId;

                return (
                  <article
                    key={giftIdea.id}
                    className="relative rounded-3xl bg-white p-6 shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-black uppercase tracking-[0.18em] text-red-800">
                          🎁 {getName(giftIdea)}
                        </p>

                        <h3 className="mt-3 text-xl font-bold text-gray-900">
                          {giftIdea.idea}
                        </h3>
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(giftIdea)}
                            className="rounded-full bg-green-50 px-3 py-2 text-sm font-bold text-green-800 transition hover:bg-green-100"
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDelete(giftIdea.id)}
                            className="rounded-full p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-700"
                            aria-label={`Delete ${giftIdea.idea}`}
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>

                    {giftIdea.link && (
                      <a
                        href={getLinkUrl(giftIdea.link)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-5 inline-block font-bold text-green-800 hover:underline"
                      >
                        View gift link →
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="mt-12 text-center">
          <Link
            to="/secret-santa"
            className="inline-block rounded-full bg-green-900 px-7 py-3 font-bold text-white shadow-md transition hover:bg-green-800"
          >
            ← Back to Secret Santa
          </Link>
        </div>
      </div>
    </main>
  );
}

export default SecretSantaGiftIdeas;
