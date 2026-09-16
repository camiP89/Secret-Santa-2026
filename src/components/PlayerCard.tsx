import type { Player } from "../data/players";

type PlayerCardProps = {
  player: Player;
  onReveal: (player: Player) => void;
  isRevealed: boolean;
  isLocked: boolean;
};

function PlayerCard({
  player,
  onReveal,
  isRevealed,
  isLocked,
}: PlayerCardProps) {
  return (
    <button
      onClick={() => onReveal(player)}
      disabled={isRevealed || isLocked}
      className="rounded-xl bg-red-800 px-6 py-4 text-white disabled:cursor-not-allowed disabled:bg-gray-500"
    >
      {isRevealed
        ? `Revealed: ${player.name} 🔒`
        : isLocked
          ? `${player.name} 🔒`
          : `Reveal for ${player.name}`}
    </button>
  );
}

export default PlayerCard;
