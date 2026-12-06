import { useId } from "react";
import { avatarById } from "@/lib/avatars";
import { parseItem, tierPaint, type Slot } from "@/games/math-mines/gear";

const INK = "#1a120c";

function wornTier(items: { itemId: string; equipped: boolean }[], slot: Slot): number {
  for (const item of items) {
    if (!item.equipped) continue;
    const parsed = parseItem(item.itemId);
    if (parsed?.slot === slot) return parsed.tier;
  }
  return 0;
}

function Metal({ id, paint }: { id: string; paint: { main: string; light: string; dark: string } }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor={paint.light} />
      <stop offset="38%" stopColor={paint.main} />
      <stop offset="100%" stopColor={paint.dark} />
    </linearGradient>
  );
}

export function Warrior({
  avatar,
  items,
  compact = false,
}: {
  avatar: string;
  items: { itemId: string; equipped: boolean }[];
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const boots = wornTier(items, "boots");
  const helmet = wornTier(items, "helmet");
  const sword = wornTier(items, "sword");
  const armour = wornTier(items, "armour");
  const costume = wornTier(items, "costume");
  const face = avatarById(avatar).emoji;
  const plate = armour ? tierPaint(armour) : costume ? tierPaint(costume) : null;
  const boot = boots ? tierPaint(boots) : null;
  const helm = helmet ? tierPaint(helmet) : null;
  const blade = sword ? tierPaint(sword) : null;
  const cloth = plate?.main ?? "#f4e4c4";
  const clothDark = plate?.dark ?? "#c4a574";

  return (
    <svg
      viewBox="0 0 200 260"
      role="img"
      aria-label="Your warrior"
      className={compact ? "h-16 w-16" : "mx-auto h-64 w-full max-w-64"}
    >
      <defs>
        <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe0c2" />
          <stop offset="100%" stopColor="#e7b48a" />
        </linearGradient>
        <Metal id={`${uid}-plate`} paint={plate ?? { main: "#f4e4c4", light: "#fff6e4", dark: "#c4a574" }} />
        <Metal id={`${uid}-boot`} paint={boot ?? { main: "#c08457", light: "#e7c4a2", dark: "#7c4a2d" }} />
        <Metal id={`${uid}-helm`} paint={helm ?? { main: "#f4e4c4", light: "#fff6e4", dark: "#c4a574" }} />
        <Metal id={`${uid}-blade`} paint={blade ?? { main: "#d6d3d1", light: "#f5f5f4", dark: "#78716c" }} />
        <mask id={`${uid}-helm-hole`}>
          <rect width="200" height="260" fill="white" />
          <ellipse cx="100" cy="92" rx="22" ry="18" fill="black" />
        </mask>
      </defs>

      <ellipse cx="100" cy="246" rx="52" ry="10" fill="#000" opacity="0.28" />

      {costume ? (
        <path
          d="M52 118 Q28 160 40 232 L160 232 Q172 160 148 118 Q124 136 100 128 Q76 136 52 118 Z"
          fill={tierPaint(costume).main}
          stroke={tierPaint(costume).dark}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ) : null}

      <path
        d="M78 168 H96 Q98 200 90 224 H74 Q70 196 78 168 Z"
        fill={boot ? `url(#${uid}-boot)` : "#f0d2b4"}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M104 168 H122 Q130 196 126 224 H110 Q102 200 104 168 Z"
        fill={boot ? `url(#${uid}-boot)` : "#f0d2b4"}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M62 214 Q82 204 100 214 L96 232 Q78 240 60 228 Z"
        fill={boot ? `url(#${uid}-boot)` : "#f0d2b4"}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M100 214 Q118 204 140 214 L142 228 Q122 240 104 232 Z"
        fill={boot ? `url(#${uid}-boot)` : "#f0d2b4"}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {boot ? (
        <>
          <path d="M66 214 H96" stroke={boot.light} strokeWidth="3" strokeLinecap="round" />
          <path d="M106 214 H136" stroke={boot.light} strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M70 220 H92" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
          <path d="M110 220 H132" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      <path
        d="M70 112 Q100 96 130 112 L136 170 Q100 186 64 170 Z"
        fill={armour || costume ? `url(#${uid}-plate)` : cloth}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M92 118 L108 118 L102 162 Z" fill="#fff" opacity="0.28" />
      {armour ? (
        <path
          d="M86 128 H114 L110 156 H90 Z"
          fill={plate?.light}
          opacity="0.55"
          stroke={plate?.dark}
          strokeWidth="2"
        />
      ) : (
        <path d="M78 158 H122" stroke={clothDark} strokeWidth="6" strokeLinecap="round" />
      )}
      {armour >= 5 ? <circle cx="100" cy="142" r="7" fill={plate?.light} stroke={INK} strokeWidth="2" /> : null}

      <ellipse cx="62" cy="124" rx="18" ry="14" fill={`url(#${uid}-plate)`} stroke={INK} strokeWidth="3.5" />
      <ellipse cx="138" cy="124" rx="18" ry="14" fill={`url(#${uid}-plate)`} stroke={INK} strokeWidth="3.5" />
      <path
        d="M46 128 Q40 156 52 176"
        fill="none"
        stroke={armour || costume ? cloth : "#f0d2b4"}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d="M154 128 Q162 150 150 168"
        fill="none"
        stroke={armour || costume ? cloth : "#f0d2b4"}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <circle cx="50" cy="178" r="9" fill={`url(#${uid}-skin)`} stroke={INK} strokeWidth="3" />

      <circle cx="100" cy="78" r="36" fill={`url(#${uid}-skin)`} stroke={INK} strokeWidth="3.5" />
      <text x="100" y="90" textAnchor="middle" fontSize="36">
        {face}
      </text>

      {helm ? (
        <g mask={`url(#${uid}-helm-hole)`}>
          <path
            d={
              helmet >= 5
                ? "M58 86 Q58 22 100 18 Q142 22 142 86 L132 108 Q100 92 68 108 Z"
                : "M64 84 Q64 34 100 28 Q136 34 136 84 L126 104 Q100 90 74 104 Z"
            }
            fill={`url(#${uid}-helm)`}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {helmet >= 5 ? (
            <path d="M100 18 Q108 4 100 0 Q92 4 100 18" fill={helm.dark} stroke={INK} strokeWidth="2" />
          ) : null}
          {helmet >= 7 ? (
            <>
              <path d="M70 58 Q48 20 62 16 Q78 36 80 58" fill={helm.main} stroke={INK} strokeWidth="3" />
              <path d="M130 58 Q152 20 138 16 Q122 36 120 58" fill={helm.main} stroke={INK} strokeWidth="3" />
            </>
          ) : null}
        </g>
      ) : null}

      {blade ? (
        <g>
          <path
            d="M158 156 L168 46 L180 54 L172 162 Z"
            fill={`url(#${uid}-blade)`}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M166 70 L170 64 L168 140" fill="none" stroke={blade.light} strokeWidth="3" strokeLinecap="round" />
          <rect x="146" y="152" width="40" height="10" rx="4" fill={blade.dark} stroke={INK} strokeWidth="3" />
          <rect x="162" y="160" width="10" height="22" rx="4" fill="#6b3f24" stroke={INK} strokeWidth="3" />
          <circle cx="167" cy="188" r="7" fill={sword >= 4 ? blade.light : blade.main} stroke={INK} strokeWidth="3" />
        </g>
      ) : (
        <circle cx="156" cy="168" r="9" fill={`url(#${uid}-skin)`} stroke={INK} strokeWidth="3" />
      )}
    </svg>
  );
}
