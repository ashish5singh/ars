"use client";

import { motion, useReducedMotion } from "motion/react";
import { avatarById } from "@/lib/avatars";

const PALETTES = [
  { body: "#7C5CFF", dark: "#3B2A86", eye: "#C8FFB0", antenna: "#FFD166" },
  { body: "#FF5D8F", dark: "#8C2348", eye: "#FFF3B0", antenna: "#7CFFCB" },
  { body: "#2EC4B6", dark: "#0E6E68", eye: "#FFE66D", antenna: "#FF8B8B" },
  { body: "#FF9F1C", dark: "#8A4B00", eye: "#E0FBFC", antenna: "#CDB4FF" },
  { body: "#4CC9F0", dark: "#1B4B7A", eye: "#FF8FA3", antenna: "#FFE66D" },
  { body: "#C77DFF", dark: "#5A189A", eye: "#80FFDB", antenna: "#FFD166" },
];

function Astronaut({ emoji, compact = false }: { emoji: string; compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 110"
      className={compact ? "h-20 w-14 sm:h-28 sm:w-20" : "h-28 w-20 sm:h-36 sm:w-24"}
      aria-hidden
    >
      <ellipse cx="40" cy="104" rx="18" ry="4" fill="#00000055" />
      <path
        d="M58 64c10 2 16 12 12 22"
        fill="none"
        stroke="#f4f7ff"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d="M24 62h32v26a12 12 0 0 1-12 12H36a12 12 0 0 1-12-12V62z" fill="#f7f8ff" />
      <path d="M30 74h20v8H30z" fill="#7c5cff" />
      <circle cx="40" cy="38" r="22" fill="#f7f8ff" />
      <circle cx="40" cy="40" r="15" fill="#16324f" />
      <text x="40" y="46" textAnchor="middle" fontSize="16">
        {emoji}
      </text>
    </svg>
  );
}

function Robot({
  palette,
  antenna,
  eyes,
  compact = false,
}: {
  palette: (typeof PALETTES)[number];
  antenna: number;
  eyes: "round" | "visor";
  compact?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 90 120"
      className={compact ? "h-20 w-16 sm:h-28 sm:w-20" : "h-28 w-20 sm:h-36 sm:w-28"}
      aria-hidden
    >
      <ellipse cx="45" cy="114" rx="24" ry="4" fill="#00000055" />
      {antenna === 0 ? (
        <>
          <line x1="45" y1="30" x2="45" y2="12" stroke={palette.antenna} strokeWidth="4" />
          <circle cx="45" cy="9" r="6" fill={palette.antenna} />
        </>
      ) : null}
      {antenna === 1 ? (
        <polyline
          points="45,30 34,20 52,14 40,4"
          fill="none"
          stroke={palette.antenna}
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ) : null}
      {antenna === 2 ? (
        <>
          <line x1="32" y1="28" x2="26" y2="8" stroke={palette.antenna} strokeWidth="4" />
          <line x1="58" y1="28" x2="64" y2="8" stroke={palette.antenna} strokeWidth="4" />
          <circle cx="26" cy="7" r="5" fill={palette.antenna} />
          <circle cx="64" cy="7" r="5" fill={palette.antenna} />
        </>
      ) : null}
      <rect x="16" y="30" width="58" height="42" rx="12" fill={palette.body} />
      {eyes === "round" ? (
        <>
          <circle cx="34" cy="50" r="7" fill={palette.eye} />
          <circle cx="56" cy="50" r="7" fill={palette.eye} />
          <circle cx="34" cy="50" r="3" fill="#1b2434" />
          <circle cx="56" cy="50" r="3" fill="#1b2434" />
        </>
      ) : (
        <rect x="26" y="44" width="38" height="12" rx="6" fill={palette.eye} />
      )}
      <rect x="24" y="76" width="42" height="18" rx="6" fill={palette.dark} />
      <path
        d="M18 70c-14 4-16 18-8 26"
        fill="none"
        stroke={palette.body}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect x="14" y="96" width="62" height="12" rx="6" fill="#1c2434" />
      <circle cx="28" cy="102" r="3" fill="#ffc857" />
      <circle cx="45" cy="102" r="3" fill="#ffc857" />
      <circle cx="62" cy="102" r="3" fill="#ffc857" />
    </svg>
  );
}

export function Scene({
  level,
  score,
  username,
  avatar,
}: {
  level: number;
  score: number;
  username: string;
  avatar: string;
}) {
  const reduced = useReducedMotion();
  const shift = score >= 0 ? -score * 5 : -score * 10;
  const palette = PALETTES[(level - 1) % PALETTES.length] ?? PALETTES[0];
  const antenna = (level - 1) % 3;
  const eyes = level % 2 === 0 ? "visor" : "round";
  const emoji = avatarById(avatar).emoji;

  return (
    <div className="tug-scene relative min-h-32 overflow-hidden rounded-[1.8rem] bg-[radial-gradient(ellipse_at_center,#1d4e89_0%,#0b1a33_58%,#07111f_100%)] ring-1 ring-white/15 sm:min-h-52">
      <div className="starfield opacity-80" />
      <p className="absolute top-3 left-3 z-20 rounded-full bg-black/35 px-3 py-1 text-sm font-bold sm:text-base">
        {username}&apos;s team
      </p>
      <p className="absolute top-3 right-3 z-20 rounded-full bg-black/35 px-3 py-1 text-sm font-bold sm:text-base">
        Robot Mk-{level}
      </p>
      <motion.div
        className="absolute inset-x-0 top-[46%] z-0 h-16"
        initial={false}
        animate={{ x: `${shift}%` }}
        transition={
          reduced ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 20 }
        }
      >
        <div className="absolute top-1/2 left-1/2 h-4 w-[220%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[repeating-linear-gradient(90deg,#f6d36b_0_10px,#c9842a_10px_20px)] shadow-[0_4px_0_#7a4e10]" />
        <svg
          viewBox="0 0 40 70"
          className="absolute top-0 left-1/2 h-14 w-8 -translate-x-1/2"
          aria-hidden
        >
          <line x1="8" y1="4" x2="8" y2="66" stroke="#f8fafc" strokeWidth="3" />
          <path d="M10 8h24l-8 14 8 14H10z" fill="#ff3358" />
        </svg>
      </motion.div>
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between px-1 sm:px-3">
        <div className="flex items-end">
          <span className="hidden sm:block">
            <Astronaut emoji="⭐" compact />
          </span>
          <Astronaut emoji={emoji} />
          <span className="hidden md:block">
            <Astronaut emoji="🌙" compact />
          </span>
        </div>
        <div className="flex items-end">
          <span className="hidden md:block">
            <Robot palette={palette} antenna={antenna} eyes={eyes} compact />
          </span>
          <Robot palette={palette} antenna={(antenna + 1) % 3} eyes={eyes} />
          <span className="hidden sm:block">
            <Robot palette={palette} antenna={(antenna + 2) % 3} eyes={eyes} compact />
          </span>
        </div>
      </div>
    </div>
  );
}
