export function playPath(playerId: number) {
  return `/play/${playerId}`;
}

export function gamePath(playerId: number, slug: string) {
  return `/play/${playerId}/${slug}`;
}

/** The address names this signed-in player, so their page is not another child's. */
export function routeMatchesPlayer(routePlayerId: string, playerId: number): boolean {
  const id = Number(routePlayerId);
  return Number.isInteger(id) && id === playerId;
}

/** A finished round may be stored only for the player who is signed in now. */
export function describeRoundOwner(
  sessionPlayerId: number | null,
  claimedPlayerId: number,
):
  | { ok: true; playerId: number }
  | { ok: false; stale: boolean; error: string } {
  if (sessionPlayerId == null) {
    return { ok: false, stale: false, error: "Pick a player first." };
  }
  if (sessionPlayerId !== claimedPlayerId) {
    return { ok: false, stale: true, error: "That round belongs to another player." };
  }
  return { ok: true, playerId: sessionPlayerId };
}
