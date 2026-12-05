import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getPlayer, listPlayers, type Player } from "@/lib/db/players";
import { getPlayerId } from "@/lib/session";

export async function loadPlayers(): Promise<Player[]> {
  await connection();
  return listPlayers(getDb());
}

export async function requirePlayer(): Promise<Player> {
  await connection();
  const id = await getPlayerId();
  if (id == null) redirect("/");
  const player = getPlayer(getDb(), id);
  if (!player) redirect("/");
  return player;
}
