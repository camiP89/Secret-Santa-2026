import { useEffect, useState } from "react";

import { supabase } from "../lib/supabaseClient";

type IdeaCategory =
  "activity" | "film" | "food" | "tradition" | "craft" | "other";

type FilterCategory = "all" | IdeaCategory;

type ChristmasIdea = {
  id: string;
  title: string;
  category: IdeaCategory;
  link: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
};

const categories: {
  value: IdeaCategory;
  label: string;
  emoji: string;
}[] = [
  {
    value: "activity",
    label: "Things to Do",
    emoji: "⛸️",
  },
  {
    value: "film",
    label: "Films",
    emoji: "🎬",
  },
  {
    value: "food",
    label: "Food & Baking",
    emoji: "🍪",
  },
  {
    value: "tradition",
    label: "Traditions",
    emoji: "🎄",
  },
  {
    value: "craft",
    label: "Crafts & Decor",
    emoji: "🎨",
  },
  {
    value: "other",
    label: "Other Ideas",
    emoji: "💡",
  },
];

function ChristmasIdeas() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<IdeaCategory>("activity");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");

  const [filter, setFilter] = useState<FilterCategory>("all");

  const [ideas, setIdeas] = useState<ChristmasIdea[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPage() {
      setIsLoading(true);
      setError("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("We could not find your account. Please log in again.");

        setIsLoading(false);
        return;
      }

      setCurrentUserId(user.id);

      const { data, error: ideasError } = await supabase
        .from("christmas_ideas")
        .select("id, title, category, link, notes, created_by, created_at")
        .order("created_at", { ascending: false });

      if (ideasError) {
        console.error("Error loading Christmas ideas:", ideasError.message);

        setError("We couldn't load the Christmas ideas. Please try again.");

        setIsLoading(false);
        return;
      }

      setIdeas((data ?? []) as ChristmasIdea[]);
      setIsLoading(false);
    }

    void loadPage();
  }, []);

  async function addIdea() {
    if (title.trim() === "") {
      window.alert("Please enter a Christmas idea.");
      return;
    }

    if (!currentUserId) {
      setError("We could not find your account. Please log in again.");
      return;
    }

    setIsSaving(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("christmas_ideas")
      .insert({
        title: title.trim(),
        category,
        link: link.trim() || null,
        notes: notes.trim() || null,
        created_by: currentUserId,
      })
      .select("id, title, category, link, notes, created_by, created_at")
      .single();

    if (insertError) {
      console.error("Error adding Christmas idea:", insertError.message);

      setError("We couldn't save your Christmas idea. Please try again.");

      setIsSaving(false);
      return;
    }

    setIdeas((previousIdeas) => [data as ChristmasIdea, ...previousIdeas]);

    setTitle("");
    setCategory("activity");
    setLink("");
    setNotes("");

    setIsSaving(false);
  }

  async function deleteIdea(idea: ChristmasIdea) {
    if (idea.created_by !== currentUserId) {
      return;
    }

    const confirmed = window.confirm("Remove this Christmas idea?");

    if (!confirmed) {
      return;
    }

    setError("");

    const { error: deleteError } = await supabase
      .from("christmas_ideas")
      .delete()
      .eq("id", idea.id);

    if (deleteError) {
      console.error("Error deleting Christmas idea:", deleteError.message);

      setError("We couldn't remove that Christmas idea. Please try again.");

      return;
    }

    setIdeas((previousIdeas) =>
      previousIdeas.filter((savedIdea) => savedIdea.id !== idea.id),
    );
  }

  function formatLink(url: string) {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }

    return `https://${url}`;
  }

  function getCategoryInfo(categoryValue: IdeaCategory) {
    return categories.find((item) => item.value === categoryValue);
  }

  const filteredIdeas =
    filter === "all" ? ideas : ideas.filter((idea) => idea.category === filter);

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* HERO */}

        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-green-950 via-green-900 to-red-950 px-6 py-14 text-center text-white shadow-2xl sm:px-10">
          <div className="text-6xl">✨</div>

          <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Christmas 2026
          </p>

          <h1 className="mt-3 text-4xl font-bold sm:text-5xl md:text-6xl">
            Christmas Ideas
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-green-100 sm:text-lg">
            A place for all those little Christmas ideas we think of and then
            forget — things to do, films to watch, food to make and traditions
            we want to try.
          </p>
        </section>

        {/* ADD IDEA */}

        <section className="mx-auto -mt-5 max-w-4xl rounded-3xl bg-white p-6 shadow-xl sm:p-8 md:p-10">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-800">
              Add an idea
            </p>

            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              What should we do this Christmas?
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-gray-600">
              Add something here and the whole family will be able to see it.
            </p>
          </div>

          {/* IDEA TITLE */}

          <div className="mt-9">
            <label
              htmlFor="idea-title"
              className="mb-2 block font-bold text-gray-800"
            >
              Your idea
            </label>

            <input
              id="idea-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Go to a Christmas market"
              className="w-full rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 text-lg outline-none transition focus:border-red-800 focus:bg-white"
            />
          </div>

          {/* CATEGORY */}

          <div className="mt-8">
            <p className="mb-3 font-bold text-gray-800">
              What type of idea is it?
            </p>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {categories.map((item) => {
                const isSelected = category === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCategory(item.value)}
                    className={`rounded-2xl border-2 p-4 text-left transition ${
                      isSelected
                        ? "border-green-800 bg-green-50 shadow-md"
                        : "border-gray-200 bg-white hover:border-green-400"
                    }`}
                  >
                    <span className="text-2xl">{item.emoji}</span>

                    <span className="ml-3 font-bold text-gray-800">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* NOTES */}

          <div className="mt-8">
            <label
              htmlFor="idea-notes"
              className="mb-2 block font-bold text-gray-800"
            >
              Notes
            </label>

            <textarea
              id="idea-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add any details you want to remember..."
              rows={4}
              className="w-full resize-none rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 outline-none transition focus:border-red-800 focus:bg-white"
            />
          </div>

          {/* LINK */}

          <div className="mt-7">
            <label
              htmlFor="idea-link"
              className="mb-2 block font-bold text-gray-800"
            >
              Link
              <span className="ml-2 text-sm font-normal text-gray-500">
                optional
              </span>
            </label>

            <input
              id="idea-link"
              type="text"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="Paste a recipe, activity, film or website link"
              className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 outline-none transition focus:border-red-800 focus:bg-white"
            />
          </div>

          {/* ERROR */}

          {error && (
            <div className="mt-6 rounded-2xl bg-red-50 p-4 text-center font-semibold text-red-800">
              {error}
            </div>
          )}

          {/* SAVE */}

          <button
            type="button"
            onClick={addIdea}
            disabled={isSaving}
            className="mt-8 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving idea..." : "✨ Add to Christmas Ideas"}
          </button>
        </section>

        {/* IDEA BOARD */}

        <section className="mt-16">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-green-800">
              Our list
            </p>

            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
              Christmas Idea Board
            </h2>

            {!isLoading && (
              <p className="mt-2 text-gray-600">
                {ideas.length === 0
                  ? "No ideas saved yet."
                  : `${ideas.length} ${
                      ideas.length === 1 ? "idea" : "ideas"
                    } to try`}
              </p>
            )}
          </div>

          {/* LOADING */}

          {isLoading && (
            <div className="mt-10 text-center">
              <div className="text-5xl">🎄</div>

              <p className="mt-4 font-semibold text-green-900">
                Loading Christmas ideas...
              </p>
            </div>
          )}

          {/* FILTERS */}

          {!isLoading && ideas.length > 0 && (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-full px-5 py-2 font-semibold transition ${
                  filter === "all"
                    ? "bg-red-900 text-white"
                    : "bg-white text-gray-700 shadow-sm hover:bg-gray-100"
                }`}
              >
                ✨ All
              </button>

              {categories.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`rounded-full px-5 py-2 font-semibold transition ${
                    filter === item.value
                      ? "bg-red-900 text-white"
                      : "bg-white text-gray-700 shadow-sm hover:bg-gray-100"
                  }`}
                >
                  {item.emoji} {item.label}
                </button>
              ))}
            </div>
          )}

          {/* EMPTY BOARD */}

          {!isLoading && ideas.length === 0 && (
            <div className="mx-auto mt-10 max-w-2xl rounded-3xl border-2 border-dashed border-green-200 bg-white/60 p-10 text-center">
              <div className="text-6xl">💡</div>

              <h3 className="mt-4 text-2xl font-bold">
                We need some Christmas ideas!
              </h3>

              <p className="mx-auto mt-2 max-w-md text-gray-600">
                Add something you'd like the family to watch, make, eat, visit
                or try this Christmas.
              </p>
            </div>
          )}

          {/* IDEA CARDS */}

          {!isLoading && filteredIdeas.length > 0 && (
            <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
              {filteredIdeas.map((idea) => {
                const categoryInfo = getCategoryInfo(idea.category);

                const canDelete = idea.created_by === currentUserId;

                return (
                  <article
                    key={idea.id}
                    className="overflow-hidden rounded-3xl bg-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-3xl">
                            {categoryInfo?.emoji ?? "✨"}
                          </div>

                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-green-800">
                              {categoryInfo?.label ?? "Christmas Idea"}
                            </span>

                            <h3 className="mt-1 text-xl font-bold text-gray-900">
                              {idea.title}
                            </h3>
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void deleteIdea(idea)}
                            aria-label={`Delete ${idea.title}`}
                            className="rounded-full p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-800"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {idea.notes && (
                        <p className="mt-5 whitespace-pre-line leading-relaxed text-gray-600">
                          {idea.notes}
                        </p>
                      )}

                      {idea.link && (
                        <a
                          href={formatLink(idea.link)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-6 inline-flex items-center gap-2 rounded-full bg-green-800 px-5 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-green-900"
                        >
                          Visit link
                          <span aria-hidden="true">↗</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!isLoading && ideas.length > 0 && filteredIdeas.length === 0 && (
            <div className="mx-auto mt-10 max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
              <div className="text-4xl">🎄</div>

              <p className="mt-3 font-semibold text-gray-600">
                No ideas in this category yet.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ChristmasIdeas;
