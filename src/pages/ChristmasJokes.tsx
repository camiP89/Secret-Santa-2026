import { useEffect, useState } from "react";

import { supabase } from "../lib/supabaseClient";

type Joke = {
  id: string;
  question: string;
  answer: string;
  custom?: boolean;
  created_by?: string;
  created_at?: string;
};

const originalJokes: Joke[] = [
  {
    id: "joke-1",
    question: "Why does Santa go down the chimney?",
    answer: "Because it soots him! 🎅",
  },
  {
    id: "joke-2",
    question: "What do you call an elf who sings?",
    answer: "A wrapper! 🎁",
  },
  {
    id: "joke-3",
    question: "Why was the snowman looking through the carrots?",
    answer: "He was picking his nose! 🥕",
  },
  {
    id: "joke-4",
    question: "What do snowmen eat for breakfast?",
    answer: "Frosted Flakes! ❄️",
  },
  {
    id: "joke-5",
    question: "Why did Santa's helper go to therapy?",
    answer: "He had low elf-esteem! 😂",
  },
  {
    id: "joke-6",
    question: "What do you call Santa when he stops moving?",
    answer: "Santa Pause! 🎅",
  },
  {
    id: "joke-7",
    question: "Why is Christmas dinner terrible at keeping secrets?",
    answer:
      "Because the potatoes have eyes, the corn has ears and the beans always spill! 😂",
  },
  {
    id: "joke-8",
    question: "What do you call a reindeer with no eyes?",
    answer: "No-eye-deer! 🦌",
  },
  {
    id: "joke-9",
    question: "What do you call a reindeer with no eyes and no legs?",
    answer: "Still no-eye-deer! 😂",
  },
  {
    id: "joke-10",
    question: "Why did Rudolph get a bad report card?",
    answer: "Because he went down in history! 🦌",
  },
  {
    id: "joke-11",
    question: "What happens if you eat Christmas decorations?",
    answer: "You get tinsel-itis! ✨",
  },
  {
    id: "joke-12",
    question: "What do elves learn at school?",
    answer: "The elf-abet! 📚",
  },
  {
    id: "joke-13",
    question: "Why did the Christmas tree go to the barber?",
    answer: "It needed to be trimmed! 🎄",
  },
  {
    id: "joke-14",
    question: "What do you call a snowman in summer?",
    answer: "A puddle! ☀️",
  },
  {
    id: "joke-15",
    question: "Why did Santa put a clock in his sleigh?",
    answer: "Because he wanted to see time fly! ⏰",
  },
  {
    id: "joke-16",
    question: "What do you get if you cross Santa with a duck?",
    answer: "A Christmas quacker! 🦆",
  },
  {
    id: "joke-17",
    question: "What do you call an obnoxious reindeer?",
    answer: "Rude-olph! 🦌",
  },
  {
    id: "joke-18",
    question: "Why did the gingerbread man go to the doctor?",
    answer: "Because he was feeling crumby! 🍪",
  },
  {
    id: "joke-19",
    question: "What is Santa's favourite type of music?",
    answer: "Wrap music! 🎵",
  },
  {
    id: "joke-20",
    question: "Why don't Christmas trees ever knit?",
    answer: "Because they always drop their needles! 🎄",
  },
  {
    id: "joke-21",
    question: "What did one snowman say to the other snowman?",
    answer: "Can you smell carrots? ☃️",
  },
  {
    id: "joke-22",
    question: "Why did the turkey join the Christmas band?",
    answer: "Because it already had drumsticks! 🥁",
  },
  {
    id: "joke-23",
    question: "What do you call Santa's helpers taking photos?",
    answer: "Elfies! 📸",
  },
  {
    id: "joke-24",
    question: "Why is Santa getting nervous about chimneys?",
    answer: "Because he's becoming Claus-trophobic! 🎅",
  },
  {
    id: "joke-25",
    question: "A man bought his wife a fridge for Christmas. What happened?",
    answer: "You should have seen her face light up when she opened it! 😂",
  },
];

function ChristmasJokes() {
  const [customJokes, setCustomJokes] = useState<Joke[]>([]);
  const [currentJoke, setCurrentJoke] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const [newQuestion, setNewQuestion] = useState("");
  const [newAnswer, setNewAnswer] = useState("");

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const jokes = [...originalJokes, ...customJokes];

  const joke = jokes[currentJoke];

  const progress = Math.round(((currentJoke + 1) / jokes.length) * 100);

  useEffect(() => {
    async function loadCustomJokes() {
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

      const { data, error: jokesError } = await supabase
        .from("christmas_jokes")
        .select("id, question, answer, created_by, created_at")
        .order("created_at", { ascending: true });

      if (jokesError) {
        console.error("Error loading Christmas jokes:", jokesError.message);

        setError("We couldn't load the family Christmas jokes.");

        setIsLoading(false);
        return;
      }

      const loadedJokes: Joke[] = (data ?? []).map((savedJoke) => ({
        ...savedJoke,
        custom: true,
      }));

      setCustomJokes(loadedJokes);
      setIsLoading(false);
    }

    void loadCustomJokes();
  }, []);

  function nextJoke() {
    setCurrentJoke((previousJoke) =>
      previousJoke === jokes.length - 1 ? 0 : previousJoke + 1,
    );

    setShowAnswer(false);
  }

  function previousJoke() {
    setCurrentJoke((previousJoke) =>
      previousJoke === 0 ? jokes.length - 1 : previousJoke - 1,
    );

    setShowAnswer(false);
  }

  function randomJoke() {
    let randomIndex = currentJoke;

    while (randomIndex === currentJoke && jokes.length > 1) {
      randomIndex = Math.floor(Math.random() * jokes.length);
    }

    setCurrentJoke(randomIndex);
    setShowAnswer(false);
  }

  async function addJoke() {
    if (newQuestion.trim() === "") {
      window.alert("Please enter the joke.");
      return;
    }

    if (newAnswer.trim() === "") {
      window.alert("Please enter the punchline.");
      return;
    }

    if (!currentUserId) {
      setError("We could not find your account. Please log in again.");
      return;
    }

    setIsSaving(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("christmas_jokes")
      .insert({
        question: newQuestion.trim(),
        answer: newAnswer.trim(),
        created_by: currentUserId,
      })
      .select("id, question, answer, created_by, created_at")
      .single();

    if (insertError) {
      console.error("Error adding Christmas joke:", insertError.message);

      setError("We couldn't save your joke. Please try again.");

      setIsSaving(false);
      return;
    }

    const newJoke: Joke = {
      ...data,
      custom: true,
    };

    setCustomJokes((previousJokes) => [...previousJokes, newJoke]);

    setNewQuestion("");
    setNewAnswer("");
    setIsSaving(false);
  }

  async function deleteCustomJoke(customJoke: Joke) {
    if (!currentUserId || customJoke.created_by !== currentUserId) {
      return;
    }

    const confirmed = window.confirm("Delete this joke?");

    if (!confirmed) {
      return;
    }

    setError("");

    const { error: deleteError } = await supabase
      .from("christmas_jokes")
      .delete()
      .eq("id", customJoke.id);

    if (deleteError) {
      console.error("Error deleting Christmas joke:", deleteError.message);

      setError("We couldn't delete that joke. Please try again.");

      return;
    }

    setCustomJokes((previousJokes) =>
      previousJokes.filter((savedJoke) => savedJoke.id !== customJoke.id),
    );

    setCurrentJoke(0);
    setShowAnswer(false);
  }

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* HERO */}

        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-red-950 via-red-900 to-green-950 px-6 py-14 text-center text-white shadow-2xl sm:px-10">
          <div className="text-6xl">😂</div>

          <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Christmas 2026
          </p>

          <h1 className="mt-3 text-4xl font-bold sm:text-5xl md:text-6xl">
            Christmas Jokes
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-red-100 sm:text-lg">
            Terrible Christmas jokes, questionable punchlines and plenty of
            festive groaning. Guess the answer before revealing it.
          </p>
        </section>

        {/* JOKE PLAYER */}

        <section className="mx-auto -mt-5 max-w-3xl rounded-3xl bg-white p-6 shadow-xl sm:p-8 md:p-10">
          <div className="flex items-center justify-between text-sm font-semibold text-gray-500">
            <span>
              Joke {currentJoke + 1} of {jokes.length}
            </span>

            <span>{progress}%</span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-green-800 transition-all duration-500"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <div className="mt-10 text-center">
            <div className="text-5xl">🎄</div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.25em] text-red-800">
              Can you guess it?
            </p>

            <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-bold leading-relaxed text-gray-900 sm:text-3xl">
              {joke.question}
            </h2>
          </div>

          {!showAnswer ? (
            <button
              type="button"
              onClick={() => setShowAnswer(true)}
              className="mt-10 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
            >
              🎁 Reveal the Answer
            </button>
          ) : (
            <div className="mt-10 rounded-3xl bg-gradient-to-br from-green-50 to-amber-50 p-8 text-center ring-2 ring-green-200">
              <div className="text-5xl">🤣</div>

              <p className="mt-5 text-sm font-black uppercase tracking-[0.25em] text-green-800">
                Punchline
              </p>

              <p className="mt-4 text-2xl font-bold text-gray-900 sm:text-3xl">
                {joke.answer}
              </p>
            </div>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={previousJoke}
              className="rounded-xl border-2 border-gray-200 bg-white px-5 py-3 font-semibold text-gray-700 transition hover:border-green-700 hover:bg-green-50"
            >
              ← Previous
            </button>

            <button
              type="button"
              onClick={randomJoke}
              className="rounded-xl border-2 border-amber-300 bg-amber-50 px-5 py-3 font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              🎲 Random Joke
            </button>

            <button
              type="button"
              onClick={nextJoke}
              className="rounded-xl bg-green-800 px-5 py-3 font-semibold text-white transition hover:bg-green-900"
            >
              Next →
            </button>
          </div>
        </section>

        {/* ADD YOUR OWN JOKE */}

        <section className="mx-auto mt-14 max-w-3xl rounded-3xl bg-white p-6 shadow-xl sm:p-8 md:p-10">
          <div className="text-center">
            <div className="text-5xl">🎤</div>

            <p className="mt-4 text-sm font-bold uppercase tracking-[0.25em] text-green-800">
              Your turn
            </p>

            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              Add Your Own Christmas Joke
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-gray-600">
              Think you can do better? Add your own Christmas joke and everyone
              in the family will be able to see it.
            </p>
          </div>

          {/* JOKE */}

          <div className="mt-8">
            <label
              htmlFor="new-joke"
              className="mb-2 block font-bold text-gray-800"
            >
              Joke
            </label>

            <textarea
              id="new-joke"
              value={newQuestion}
              onChange={(event) => setNewQuestion(event.target.value)}
              placeholder="Why did Santa..."
              rows={3}
              className="w-full resize-none rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 outline-none transition focus:border-green-800 focus:bg-white"
            />
          </div>

          {/* PUNCHLINE */}

          <div className="mt-6">
            <label
              htmlFor="new-answer"
              className="mb-2 block font-bold text-gray-800"
            >
              Punchline
            </label>

            <textarea
              id="new-answer"
              value={newAnswer}
              onChange={(event) => setNewAnswer(event.target.value)}
              placeholder="Because..."
              rows={3}
              className="w-full resize-none rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 outline-none transition focus:border-green-800 focus:bg-white"
            />
          </div>

          {error && (
            <div className="mt-6 rounded-2xl bg-red-50 p-4 text-center font-semibold text-red-800">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={addJoke}
            disabled={isSaving}
            className="mt-7 w-full rounded-2xl bg-gradient-to-r from-green-900 to-green-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving joke..." : "😂 Add Joke"}
          </button>
        </section>

        {/* FAMILY JOKES */}

        {isLoading && (
          <section className="mx-auto mt-14 max-w-4xl text-center">
            <div className="text-5xl">🎄</div>

            <p className="mt-4 font-semibold text-green-900">
              Loading family jokes...
            </p>
          </section>
        )}

        {!isLoading && customJokes.length > 0 && (
          <section className="mx-auto mt-14 max-w-4xl">
            <div className="text-center">
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-800">
                Added by us
              </p>

              <h2 className="mt-2 text-3xl font-bold">Family Jokes</h2>

              <p className="mt-2 text-gray-600">
                {customJokes.length}{" "}
                {customJokes.length === 1 ? "joke" : "jokes"} added
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-5">
              {customJokes.map((customJoke) => {
                const canDelete = customJoke.created_by === currentUserId;

                return (
                  <article
                    key={customJoke.id}
                    className="rounded-3xl bg-white p-6 shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold uppercase tracking-wider text-green-800">
                          😂 Christmas Joke
                        </p>

                        <h3 className="mt-2 text-xl font-bold text-gray-900">
                          {customJoke.question}
                        </h3>

                        <p className="mt-4 text-lg text-gray-600">
                          {customJoke.answer}
                        </p>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void deleteCustomJoke(customJoke)}
                          aria-label="Delete joke"
                          className="rounded-full p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-800"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default ChristmasJokes;
