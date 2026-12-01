import { useState } from "react";
import { generateAssignments } from "../utils/generateAssignments";
import PlayerCard from "../components/PlayerCard";
import { players } from "../data/players";

function SecretSanta() {
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  const [revealedPlayers, setRevealedPlayers] = useState<string[]>([]);

  const [assignments, setAssignments] = useState(() =>
    generateAssignments(players.map((player) => player.name)),
  );

  const allPlayersRevealed = revealedPlayers.length === players.length;

  const progressPercentage = Math.round(
    (revealedPlayers.length / players.length) * 100,
  );

  function handleReveal(playerName: string) {
    setSelectedPlayer(playerName);

    setRevealedPlayers((previousPlayers) => {
      if (previousPlayers.includes(playerName)) {
        return previousPlayers;
      }

      return [...previousPlayers, playerName];
    });
  }

  function handleHideResult() {
    setSelectedPlayer(null);
  }

  function handleReset() {
    const confirmed = window.confirm(
      "Are you sure you want to reset Secret Santa?",
    );

    if (!confirmed) {
      return;
    }

    const newAssignments = generateAssignments(
      players.map((player) => player.name),
    );

    setAssignments(newAssignments);
    setSelectedPlayer(null);
    setRevealedPlayers([]);
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-cream px-4 py-10 sm:px-6">
      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="absolute -left-24 top-32 h-72 w-72 rounded-full bg-red-200/30 blur-3xl"
      ></div>

      <div
        aria-hidden="true"
        className="absolute -right-24 top-80 h-80 w-80 rounded-full bg-green-200/30 blur-3xl"
      ></div>

      <div className="relative mx-auto max-w-6xl">
        {/* HERO */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-red-950 via-red-900 to-red-800 px-6 py-12 text-center text-white shadow-2xl sm:px-10">
          <div className="mb-4 text-5xl">🎅</div>

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Christmas 2026
          </p>

          <h1 className="text-4xl font-bold sm:text-5xl md:text-6xl">
            Secret Santa
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-red-100 sm:text-lg">
            The names have been mixed, the presents are waiting and the secret
            must be kept. Choose your name below to discover who you're buying
            for.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm font-semibold">
            <span className="rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              🎁 One person each
            </span>

            <span className="rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              🤫 Keep it secret
            </span>

            <span className="rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              🎄 Have fun
            </span>
          </div>
        </section>

        {/* INSTRUCTIONS */}
        <section className="mx-auto -mt-5 max-w-4xl rounded-2xl bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
          <div className="grid gap-5 text-center sm:grid-cols-3">
            <div>
              <div className="text-3xl">1️⃣</div>
              <h2 className="mt-2 font-bold text-red-950">Find your name</h2>
              <p className="mt-1 text-sm text-gray-600">
                Choose only your own player card.
              </p>
            </div>

            <div>
              <div className="text-3xl">2️⃣</div>
              <h2 className="mt-2 font-bold text-red-950">
                Reveal your person
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Make sure nobody else is looking.
              </p>
            </div>

            <div>
              <div className="text-3xl">3️⃣</div>
              <h2 className="mt-2 font-bold text-red-950">Hide your result</h2>
              <p className="mt-1 text-sm text-gray-600">
                Then pass the device to the next person.
              </p>
            </div>
          </div>
        </section>

        {/* PLAYERS */}
        <section className="mt-14 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-800">
            Who's next?
          </p>

          <h2 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">
            Choose your name
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-gray-600">
            Tap your card when you're ready. Once you've seen your Secret Santa
            assignment, hide the result before handing the screen over.
          </p>

          {/* PROGRESS */}
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl bg-white p-5 shadow-md">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-semibold text-gray-700">
                Secret Santa progress
              </span>

              <span className="font-bold text-red-900">
                {revealedPlayers.length} / {players.length}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-green-700 to-green-900 transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>

            <p className="mt-3 text-sm text-gray-500">
              {progressPercentage}% revealed
            </p>
          </div>

          {/* PLAYER CARDS */}
          <div className="mt-10 flex flex-col items-center gap-5">
            {players.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                onReveal={(player) => handleReveal(player.name)}
                isRevealed={revealedPlayers.includes(player.name)}
                isLocked={false}
              />
            ))}
          </div>
        </section>

        {/* SECRET RESULT */}
        {selectedPlayer && (
          <section className="mx-auto mt-12 max-w-xl">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-950 to-red-800 p-1 shadow-2xl">
              <div className="rounded-[22px] border border-white/20 bg-red-950 px-6 py-10 text-center text-white sm:px-10">
                <div className="text-5xl">🎁</div>

                <p className="mt-5 text-sm font-bold uppercase tracking-[0.25em] text-amber-300">
                  Top Secret
                </p>

                <h2 className="mt-3 text-3xl font-bold">{selectedPlayer}</h2>

                <p className="mt-3 text-lg text-red-100">
                  You are Secret Santa for...
                </p>

                <div className="my-7 rounded-2xl bg-white px-5 py-6 text-red-950 shadow-inner">
                  <p className="text-3xl font-bold sm:text-4xl">
                    🎄 {assignments[selectedPlayer]} 🎄
                  </p>
                </div>

                <p className="text-sm text-red-100">
                  Remember — don't tell anyone. 🤫
                </p>

                <button
                  onClick={handleHideResult}
                  className="mt-7 rounded-full bg-white px-7 py-3 font-bold text-red-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-50"
                >
                  Hide my result 🔒
                </button>
              </div>
            </div>
          </section>
        )}

        {/* COMPLETE */}
        {allPlayersRevealed && !selectedPlayer && (
          <section className="mx-auto mt-12 max-w-2xl">
            <div className="rounded-3xl bg-gradient-to-br from-green-800 to-green-950 p-8 text-center text-white shadow-2xl">
              <div className="text-5xl">🎄</div>

              <h2 className="mt-4 text-3xl font-bold">
                Everyone has their person!
              </h2>

              <p className="mt-3 text-green-100">
                The Secret Santa draw is complete. Now the hard part begins —
                keeping it secret until Christmas!
              </p>

              <p className="mt-5 text-2xl">🎁 ✨ 🎅 ✨ 🎁</p>
            </div>
          </section>
        )}

        {/* DEV RESET */}
        {import.meta.env.DEV && (
          <div className="mt-14 text-center">
            <p className="mb-3 text-xs uppercase tracking-widest text-gray-500">
              Development tools
            </p>

            <button
              onClick={handleReset}
              className="rounded-full bg-gray-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
            >
              Reset Secret Santa
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export default SecretSanta;
