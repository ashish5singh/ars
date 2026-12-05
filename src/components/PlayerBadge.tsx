import { avatarById } from "@/lib/avatars";

export function PlayerBadge({
  username,
  avatar,
}: {
  username: string;
  avatar: string;
}) {
  const animal = avatarById(avatar);
  return (
    <div
      data-testid="player-badge"
      className="flex min-h-12 items-center gap-1.5 rounded-full bg-white/10 py-1 pr-3 pl-1.5 ring-1 ring-white/15 sm:min-h-14 sm:gap-2 sm:pr-4 sm:pl-2"
    >
      <span className="text-2xl sm:text-3xl" aria-hidden>
        {animal.emoji}
      </span>
      <span className="text-lg font-bold sm:text-xl">{username}</span>
    </div>
  );
}
