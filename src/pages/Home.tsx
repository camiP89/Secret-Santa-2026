import { useState } from "react";
import { generateAssignments } from "../utils/generateAssignments";

import ChristmasCountdown from "../components/ChristmasCountdown";
import PlayerCard from "../components/PlayerCard";
import { players } from "../data/players";

function Home() {
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  const [revealedPlayers, setRevealedPlayers] = useState<string[]>([]);

  const [assignments, setAssignments] = useState(() =>
    generateAssignments(players.map((player) => player.name)),
  );

  const allPlayersRevealed = revealedPlayers.length === players.length;

  function handleReveal(playerName: string) {
    setSelectedPlayer(playerName);

    setRevealedPlayers((previousPlayers) => [...previousPlayers, playerName]);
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
    <main className="min-h-screen bg-cream px-6 py-10 text-center">
      <h2 className="text-5xl font-medium">Welcome to our Christmas Hub</h2>

      <p className="mt-4 text-lg font-mono">
        Christmas fun, gift ideas and Secret Santa all in one place.
      </p>

      <ChristmasCountdown />

      <section className="mt-10">
        <h2 className="mb-6 text-3xl font-bold">Secret Santa Players</h2>

        <p className="mb-6">
          {revealedPlayers.length} of {players.length} players have revealed
        </p>

        <div className="flex flex-wrap justify-center gap-4">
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

        {selectedPlayer && (
          <div className="mx-auto mt-8 max-w-md rounded-xl bg-red-900 p-6 text-white shadow-lg">
            <p className="text-2xl font-bold">
              🎁 {selectedPlayer}, you are Secret Santa for{" "}
              {assignments[selectedPlayer]}!
            </p>

            <button
              onClick={handleHideResult}
              className="mt-5 rounded-lg bg-white px-5 py-2 font-bold text-red-900"
            >
              Hide my result 🔒
            </button>
          </div>
        )}

        {allPlayersRevealed && (
          <div className="mx-auto mt-6 max-w-md rounded-xl bg-green-800 p-6 text-white">
            <p className="text-2xl font-bold">
              🎄 Everyone has revealed! Merry Christmas! 🎄
            </p>
          </div>
        )}

        {import.meta.env.DEV && (
          <button
            onClick={handleReset}
            className="mt-8 rounded-xl bg-gray-800 px-6 py-3 text-white"
          >
            Reset Secret Santa
          </button>
        )}
      </section>
    </main>
  );
}

export default Home;
