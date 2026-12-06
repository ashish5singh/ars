import { describe, expect, it } from "vitest";
import { describeRoundOwner, gamePath, playPath, routeMatchesPlayer } from "./paths";

describe("player addresses", () => {
  it("gives each player their own hub and game", () => {
    expect(playPath(1)).toBe("/play/1");
    expect(playPath(2)).toBe("/play/2");
    expect(playPath(1)).not.toBe(playPath(2));

    expect(gamePath(1, "tug-of-war")).toBe("/play/1/tug-of-war");
    expect(gamePath(2, "tug-of-war")).toBe("/play/2/tug-of-war");
    expect(gamePath(1, "tug-of-war")).not.toBe(gamePath(2, "tug-of-war"));
    expect(gamePath(1, "tug-of-war")).not.toBe(gamePath(1, "another-game"));
  });

  it("accepts only the address that names the signed-in player", () => {
    expect(routeMatchesPlayer("1", 1)).toBe(true);
    expect(routeMatchesPlayer("2", 1)).toBe(false);
    expect(routeMatchesPlayer("12", 1)).toBe(false);
    expect(routeMatchesPlayer("1", 12)).toBe(false);
    expect(routeMatchesPlayer("nope", 1)).toBe(false);
    expect(routeMatchesPlayer("1.5", 1)).toBe(false);
    expect(routeMatchesPlayer("", 1)).toBe(false);
  });
});

describe("round owner", () => {
  it("stores a round for the signed-in player", () => {
    expect(describeRoundOwner(4, 4)).toEqual({ ok: true, playerId: 4 });
  });

  it("drops a round that arrives after a different player was chosen", () => {
    expect(describeRoundOwner(2, 1)).toEqual({
      ok: false,
      stale: true,
      error: "That round belongs to another player.",
    });
  });

  it("asks for a player when nobody is signed in", () => {
    expect(describeRoundOwner(null, 1)).toEqual({
      ok: false,
      stale: false,
      error: "Pick a player first.",
    });
  });
});
