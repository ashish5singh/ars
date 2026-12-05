import "server-only";
import { cookies } from "next/headers";

const COOKIE = "ars_player";
const YEAR = 60 * 60 * 24 * 365;

export async function getPlayerId(): Promise<number | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function setPlayerId(id: number) {
  const jar = await cookies();
  jar.set(COOKIE, String(id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: YEAR,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearPlayerId() {
  const jar = await cookies();
  jar.delete(COOKIE);
}
