"use client";

import { useActionState, useState } from "react";
import { createPlayer } from "@/app/actions";
import { AVATARS } from "@/lib/avatars";
import { BigButton } from "@/components/BigButton";

export function NewPlayerForm() {
  const [avatar, setAvatar] = useState<(typeof AVATARS)[number]["id"]>(AVATARS[0].id);
  const [state, action, pending] = useActionState(createPlayer, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="username" className="text-lg font-bold">
          Name
        </label>
        <input
          id="username"
          name="username"
          required
          maxLength={16}
          autoComplete="nickname"
          pattern="[A-Za-z0-9 ]{1,16}"
          placeholder="Your name"
          className="mt-2 w-full rounded-[1.4rem] bg-white px-5 py-4 text-2xl font-bold text-slate-900 outline-none ring-4 ring-transparent focus:ring-[#ffc857]"
        />
      </div>
      <fieldset>
        <legend className="text-lg font-bold">Pick an animal</legend>
        <input type="hidden" name="avatar" value={avatar} />
        <div className="mt-2 grid grid-cols-4 gap-2">
          {AVATARS.map((animal) => {
            const selected = avatar === animal.id;
            return (
              <button
                key={animal.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setAvatar(animal.id)}
                className={`flex min-h-20 flex-col items-center justify-center rounded-[1.2rem] text-center ring-2 ${
                  selected
                    ? "bg-[#ffc857] text-[#2a1c00] ring-[#ffc857]"
                    : "bg-white/10 ring-white/15"
                }`}
              >
                <span className="text-3xl" aria-hidden>
                  {animal.emoji}
                </span>
                <span className="text-sm font-bold">{animal.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      {state?.error ? (
        <p role="alert" className="text-lg font-bold text-[#ffb4b4]">
          {state.error}
        </p>
      ) : null}
      <BigButton type="submit" disabled={pending} className="w-full">
        {pending ? "Opening…" : "Start playing"}
      </BigButton>
    </form>
  );
}
