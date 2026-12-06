import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type ArchivedPoll = {
  id: string;
  question: string;
  poll_type: "people" | "multiple-choice" | "this-or-that";
  created_at: string;
  archived_at: string;

  poll_options: {
    id: string;
    option_text: string;
  }[];

  poll_votes: {
    option_id: string;
  }[];
};

function PollArchive() {
  const [archivedPolls, setArchivedPolls] = useState<ArchivedPoll[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [openPollId, setOpenPollId] = useState<string | null>(null);

  useEffect(() => {
    async function loadArchivedPolls() {
      try {
        setIsLoading(true);
        setError("");

        const { data, error: archiveError } = await supabase
          .from("polls")
          .select(
            "id, question, poll_type, created_at, archived_at, poll_options(id, option_text), poll_votes(option_id)",
          )
          .not("archived_at", "is", null)
          .order("archived_at", { ascending: false });

        if (archiveError) {
          throw archiveError;
        }

        setArchivedPolls((data ?? []) as ArchivedPoll[]);
      } catch (caughtError) {
        console.error(caughtError);

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Could not load the poll archive.",
        );
      } finally {
        setIsLoading(false);
      }
    }

    void loadArchivedPolls();
  }, []);

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <section className="rounded-3xl bg-gradient-to-br from-green-950 via-green-900 to-green-800 px-6 py-10 text-center text-white shadow-xl sm:px-10">
          <div className="text-5xl">📦</div>

          <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Christmas Memories
          </p>

          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Poll Archive</h1>

          <p className="mx-auto mt-4 max-w-xl text-green-100">
            Look back at finished family polls, winners and final results.
          </p>
        </section>

        {isLoading && (
          <div className="py-12 text-center text-gray-600">
            Loading archived polls...
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
            {error}
          </div>
        )}

        {!isLoading && !error && archivedPolls.length === 0 && (
          <div className="mt-8 rounded-3xl bg-white p-8 text-center shadow">
            <div className="text-4xl">📭</div>

            <h2 className="mt-3 text-2xl font-bold text-gray-900">
              No archived polls yet
            </h2>

            <p className="mt-2 text-gray-600">
              Finished polls you archive will appear here.
            </p>
          </div>
        )}

        {!isLoading && archivedPolls.length > 0 && (
          <div className="mt-8 flex flex-col gap-4">
            {archivedPolls.map((poll) => {
              const results = poll.poll_options.map((option) => {
                const voteCount = poll.poll_votes.filter(
                  (vote) => vote.option_id === option.id,
                ).length;

                return {
                  ...option,
                  voteCount,
                };
              });

              const totalVotes = poll.poll_votes.length;

              const highestVotes =
                totalVotes > 0
                  ? Math.max(...results.map((result) => result.voteCount))
                  : 0;

              const winners =
                totalVotes > 0
                  ? results.filter(
                      (result) => result.voteCount === highestVotes,
                    )
                  : [];

              const isOpen = openPollId === poll.id;

              return (
                <article
                  key={poll.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-md"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPollId((current) =>
                        current === poll.id ? null : poll.id,
                      )
                    }
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-gray-50"
                  >
                    <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
                      {poll.question}
                    </h2>

                    <span className="shrink-0 text-xl text-green-900">
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-gray-200 p-6">
                      {totalVotes === 0 ? (
                        <div className="rounded-2xl bg-gray-50 p-6 text-center">
                          <div className="text-3xl">🗳️</div>

                          <h3 className="mt-2 text-lg font-bold text-gray-900">
                            No votes recorded
                          </h3>
                        </div>
                      ) : winners.length === 1 ? (
                        <div className="rounded-2xl bg-amber-50 p-6 text-center ring-1 ring-amber-200">
                          <div className="text-4xl">🏆</div>

                          <p className="mt-3 text-xs font-black uppercase tracking-[0.25em] text-amber-700">
                            Winner
                          </p>

                          <h3 className="mt-2 text-2xl font-bold text-gray-900">
                            {winners[0].option_text}
                          </h3>

                          <p className="mt-1 text-gray-600">
                            {winners[0].voteCount}{" "}
                            {winners[0].voteCount === 1 ? "vote" : "votes"}
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl bg-green-50 p-6 text-center ring-1 ring-green-200">
                          <div className="text-4xl">🤝</div>

                          <p className="mt-3 text-xs font-black uppercase tracking-[0.25em] text-green-800">
                            Tie
                          </p>

                          <div className="mt-3 flex flex-col gap-1">
                            {winners.map((winner) => (
                              <p
                                key={winner.id}
                                className="text-xl font-bold text-gray-900"
                              >
                                {winner.option_text} — {winner.voteCount}{" "}
                                {winner.voteCount === 1 ? "vote" : "votes"}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {totalVotes > 0 && (
                        <div className="mt-6">
                          <h3 className="text-lg font-bold text-gray-900">
                            Final results
                          </h3>

                          <div className="mt-3 flex flex-col gap-3">
                            {[...results]
                              .sort((a, b) => b.voteCount - a.voteCount)
                              .map((result) => {
                                const percentage = Math.round(
                                  (result.voteCount / totalVotes) * 100,
                                );

                                return (
                                  <div
                                    key={result.id}
                                    className="rounded-2xl bg-gray-50 p-4"
                                  >
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="font-semibold text-gray-800">
                                        {result.option_text}
                                      </span>

                                      <span className="font-bold text-green-900">
                                        {result.voteCount}{" "}
                                        {result.voteCount === 1
                                          ? "vote"
                                          : "votes"}
                                      </span>
                                    </div>

                                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200">
                                      <div
                                        className="h-full rounded-full bg-green-800"
                                        style={{
                                          width: `${percentage}%`,
                                        }}
                                      />
                                    </div>

                                    <p className="mt-1 text-right text-xs text-gray-500">
                                      {percentage}%
                                    </p>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      <div className="mt-6 border-t border-gray-200 pt-4 text-sm text-gray-500">
                        <p>
                          🗳️ {totalVotes} {totalVotes === 1 ? "vote" : "votes"}{" "}
                          cast
                        </p>

                        <p className="mt-1">
                          📦 Archived{" "}
                          {new Date(poll.archived_at).toLocaleDateString(
                            "en-GB",
                            {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            },
                          )}
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default PollArchive;
