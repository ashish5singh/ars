export const AVATARS = [
  { id: "fox", emoji: "🦊", label: "Fox" },
  { id: "owl", emoji: "🦉", label: "Owl" },
  { id: "panda", emoji: "🐼", label: "Panda" },
  { id: "frog", emoji: "🐸", label: "Frog" },
  { id: "cat", emoji: "🐱", label: "Cat" },
  { id: "whale", emoji: "🐳", label: "Whale" },
  { id: "lion", emoji: "🦁", label: "Lion" },
  { id: "penguin", emoji: "🐧", label: "Penguin" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function isAvatarId(id: string): id is AvatarId {
  return AVATARS.some((avatar) => avatar.id === id);
}

export function avatarById(id: string) {
  return AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
}
