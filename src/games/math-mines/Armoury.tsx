"use client";

import { BigButton } from "@/components/BigButton";
import { Warrior } from "@/games/math-mines/Warrior";
import {
  SLOTS,
  TIERS,
  itemId,
  price,
  tierForLevel,
  tierName,
  unlockLevel,
  type Slot,
} from "@/games/math-mines/gear";

export function Armoury({
  avatar,
  coins,
  highestLevel,
  items,
  onBuy,
  onWear,
  onTakeOff,
  onClose,
}: {
  avatar: string;
  coins: number;
  highestLevel: number;
  items: { itemId: string; equipped: boolean }[];
  onBuy: (id: string) => void;
  onWear: (id: string) => void;
  onTakeOff: (id: string) => void;
  onClose: () => void;
}) {
  const owned = new Map(items.map((item) => [item.itemId, item.equipped]));
  const unlocked = tierForLevel(highestLevel);

  return (
    <section className="flex flex-col gap-4" data-testid="armoury">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-4xl font-bold">Armoury</h1>
        <BigButton tone="ghost" onClick={onClose}>
          Back
        </BigButton>
      </div>
      <p className="text-xl text-[#f6d7a7]">🪙 {coins}</p>
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <div className="rounded-[1.6rem] bg-[#152238] p-3 ring-1 ring-white/10">
          <Warrior avatar={avatar} items={items} />
        </div>
        <div className="flex flex-col gap-4">
          {SLOTS.map((slot) => (
            <SlotRow
              key={slot}
              slot={slot}
              owned={owned}
              unlocked={unlocked}
              coins={coins}
              onBuy={onBuy}
              onWear={onWear}
              onTakeOff={onTakeOff}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function SlotRow({
  slot,
  owned,
  unlocked,
  coins,
  onBuy,
  onWear,
  onTakeOff,
}: {
  slot: Slot;
  owned: Map<string, boolean>;
  unlocked: number;
  coins: number;
  onBuy: (id: string) => void;
  onWear: (id: string) => void;
  onTakeOff: (id: string) => void;
}) {
  return (
    <div>
      <h2 className="text-lg font-bold capitalize text-[#f6d7a7]">{slot}</h2>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {TIERS.map((tier) => {
          const id = itemId(slot, tier.tier);
          const has = owned.has(id);
          const wearing = owned.get(id) === true;
          const locked = tier.tier > unlocked;
          const cost = price(id);
          return (
            <button
              key={id}
              type="button"
              disabled={locked || (!has && coins < cost)}
              onClick={() => (wearing ? onTakeOff(id) : has ? onWear(id) : onBuy(id))}
              className={`min-w-28 rounded-2xl px-3 py-2 text-left disabled:opacity-50 ${
                wearing ? "bg-[#14532d] ring-2 ring-[#3ddc97]" : "bg-black/30"
              }`}
            >
              <span className="flex items-center gap-1.5 text-sm font-bold" style={{ color: tier.color }}>
                <span
                  className="h-3.5 w-3.5 rounded-full ring-2 ring-black/30"
                  style={{ background: tier.color }}
                  aria-hidden
                />
                {tierName(tier.tier)}
              </span>
              <span className="mt-1 block text-sm font-bold">
                {wearing ? "Take off" : has ? "Wear" : locked ? `🔒 Level ${unlockLevel(tier.tier)}` : `Buy ${cost}🪙`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
