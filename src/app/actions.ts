"use server";

import { redirect } from "next/navigation";
import { isAvatarId } from "@/lib/avatars";
import { getDb } from "@/lib/db";
import { findOrCreatePlayer, getPlayer, parseUsername, touchPlayer } from "@/lib/db/players";
import { playPath } from "@/lib/paths";
import { clearPlayerId, setPlayerId } from "@/lib/session";

export async function createPlayer(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const parsed = parseUsername(String(formData.get("username") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  const avatar = String(formData.get("avatar") ?? "");
  if (!isAvatarId(avatar)) return { error: "Pick an animal." };
  const { player } = findOrCreatePlayer(getDb(), parsed.name, avatar);
  touchPlayer(getDb(), player.id);
  await setPlayerId(player.id);
  redirect(playPath(player.id));
}

export async function choosePlayer(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) redirect("/");
  const player = getPlayer(getDb(), id);
  if (!player) redirect("/");
  touchPlayer(getDb(), id);
  await setPlayerId(id);
  redirect(playPath(id));
}

export async function switchPlayer() {
  await clearPlayerId();
  redirect("/");
}
