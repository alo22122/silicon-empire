"use client";

import type { BuildingType } from "@/lib/catalog";

interface FacilityVisualProps {
  type: BuildingType;
  active?: boolean;
  size?: "sm" | "md";
}

export function FacilityVisual({ type, active = false, size = "md" }: FacilityVisualProps) {
  const h = size === "sm" ? 44 : 76;
  const w = size === "sm" ? 56 : 112;

  const renderArt = () => {
    switch (type) {
      case "power_plant":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            {/* Cooling towers & smokestacks */}
            <path d="M14 60 L19 22 L29 22 L34 60 Z" fill="#3f3f46" stroke="#52525b" strokeWidth="1.5" />
            <path d="M38 60 L43 26 L53 26 L58 60 Z" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
            {/* Boiler hall */}
            <rect x="60" y="34" width="40" height="26" rx="2" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
            <rect x="66" y="40" width="12" height="10" rx="1" fill={active ? "#fbbf24" : "#18181b"} opacity={active ? 0.85 : 1} />
            <rect x="82" y="40" width="12" height="10" rx="1" fill={active ? "#34d399" : "#18181b"} opacity={active ? 0.85 : 1} />
            {/* Steam/smoke puffs */}
            {active && (
              <g opacity="0.65">
                <circle cx="24" cy="14" r="4.5" fill="#d4d4d8" className="animate-pulse" />
                <circle cx="30" cy="8" r="3.5" fill="#a1a1aa" />
                <circle cx="48" cy="18" r="4" fill="#d4d4d8" className="animate-pulse" />
              </g>
            )}
            {/* Lightning bolt */}
            <path d="M98 14 L92 25 L97 25 L94 33 L103 21 L98 21 Z" fill={active ? "#34d399" : "#52525b"} />
          </svg>
        );
      case "gas_oil_plant":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            {/* Twin oil storage tanks */}
            <rect x="12" y="34" width="22" height="26" rx="4" fill="#3f3f46" stroke="#71717a" strokeWidth="1.5" />
            <rect x="38" y="34" width="22" height="26" rx="4" fill="#27272a" stroke="#71717a" strokeWidth="1.5" />
            {/* Turbine generator */}
            <rect x="64" y="28" width="36" height="32" rx="3" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
            <circle cx="82" cy="44" r="9" fill="#18181b" stroke={active ? "#34d399" : "#52525b"} strokeWidth="2" />
            <circle cx="82" cy="44" r="3" fill={active ? "#fbbf24" : "#52525b"} />
            <rect x="74" y="16" width="6" height="12" fill="#52525b" />
            <rect x="85" y="16" width="6" height="12" fill="#52525b" />
            {active && <circle cx="77" cy="10" r="3.5" fill="#fbbf24" opacity="0.7" className="animate-pulse" />}
          </svg>
        );
      case "solar_array":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            {/* Sun */}
            <circle cx="92" cy="16" r="8" fill={active ? "#fbbf24" : "#52525b"} opacity="0.85" />
            {/* Tilted PV panels */}
            <polygon points="10,56 26,32 52,32 36,56" fill="#27272a" stroke={active ? "#34d399" : "#52525b"} strokeWidth="1.5" />
            <polygon points="44,56 60,32 86,32 70,56" fill="#27272a" stroke={active ? "#34d399" : "#52525b"} strokeWidth="1.5" />
            {/* Grid lines on panels */}
            <line x1="18" y1="44" x2="44" y2="44" stroke="#52525b" strokeWidth="1" />
            <line x1="52" y1="44" x2="78" y2="44" stroke="#52525b" strokeWidth="1" />
            {/* Battery bank */}
            <rect x="86" y="38" width="16" height="22" rx="2" fill="#3f3f46" stroke="#71717a" strokeWidth="1.2" />
            <rect x="90" y="43" width="8" height="12" fill={active ? "#34d399" : "#18181b"} />
          </svg>
        );
      case "mine":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <polygon points="8,62 44,24 80,62" fill="#27272a" stroke="#3f3f46" strokeWidth="1.5" />
            <polygon points="48,62 78,30 106,62" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
            {/* Headframe */}
            <line x1="36" y1="62" x2="44" y2="14" stroke="#a1a1aa" strokeWidth="2" />
            <line x1="52" y1="62" x2="44" y2="14" stroke="#a1a1aa" strokeWidth="2" />
            <circle cx="44" cy="18" r="5" fill="none" stroke={active ? "#fbbf24" : "#71717a"} strokeWidth="2" />
            {/* Ore cart */}
            <rect x="66" y="50" width="18" height="10" rx="2" fill="#52525b" />
            <circle cx="70" cy="61" r="2.5" fill="#d4d4d8" />
            <circle cx="80" cy="61" r="2.5" fill="#d4d4d8" />
          </svg>
        );
      case "oil_rig":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            {/* Derrick */}
            <polygon points="38,60 52,14 60,14 74,60" fill="none" stroke="#a1a1aa" strokeWidth="2" />
            <line x1="43" y1="42" x2="69" y2="42" stroke="#71717a" strokeWidth="1.5" />
            <line x1="47" y1="28" x2="65" y2="28" stroke="#71717a" strokeWidth="1.5" />
            {/* Pumpjack */}
            <line x1="16" y1="42" x2="44" y2="34" stroke={active ? "#fbbf24" : "#71717a"} strokeWidth="3" />
            <rect x="78" y="38" width="20" height="22" rx="2" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
          </svg>
        );
      case "farm":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="58" width="112" height="18" fill="#18181b" />
            {/* Silo */}
            <rect x="16" y="24" width="16" height="34" rx="2" fill="#3f3f46" stroke="#71717a" strokeWidth="1.5" />
            <path d="M16 24 Q24 14 32 24" fill="#52525b" />
            {/* Greenhouse */}
            <polygon points="40,58 40,36 58,26 76,36 76,58" fill="#27272a" stroke={active ? "#34d399" : "#52525b"} strokeWidth="1.5" />
            <line x1="48" y1="31" x2="48" y2="58" stroke="#3f3f46" strokeWidth="1" />
            <line x1="68" y1="31" x2="68" y2="58" stroke="#3f3f46" strokeWidth="1" />
            {/* Orchard trees */}
            <circle cx="92" cy="40" r="9" fill="#065f46" stroke="#34d399" strokeWidth="1.2" />
            <rect x="90" y="48" width="4" height="10" fill="#71717a" />
          </svg>
        );
      case "dairy_ranch":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="58" width="112" height="18" fill="#18181b" />
            {/* Barn */}
            <polygon points="18,58 18,34 42,18 66,34 66,58" fill="#3f3f46" stroke="#71717a" strokeWidth="1.5" />
            <rect x="34" y="42" width="16" height="16" fill="#18181b" stroke="#a1a1aa" strokeWidth="1" />
            {/* Milk Tank */}
            <rect x="74" y="30" width="22" height="28" rx="6" fill="#e4e4e7" opacity="0.85" />
            <rect x="78" y="36" width="14" height="6" fill={active ? "#34d399" : "#71717a"} />
          </svg>
        );
      case "chip_fab":
      case "assembly":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            <rect x="14" y="24" width="84" height="36" rx="4" fill="#27272a" stroke={active ? "#34d399" : "#52525b"} strokeWidth="1.5" />
            {/* Cleanroom windows */}
            <rect x="22" y="32" width="18" height="14" rx="2" fill={active ? "#34d399" : "#18181b"} opacity={active ? 0.7 : 1} />
            <rect x="46" y="32" width="18" height="14" rx="2" fill={active ? "#34d399" : "#18181b"} opacity={active ? 0.7 : 1} />
            <rect x="70" y="32" width="18" height="14" rx="2" fill={active ? "#fbbf24" : "#18181b"} opacity={active ? 0.7 : 1} />
            {/* Roof HVAC */}
            <rect x="28" y="16" width="22" height="8" rx="1" fill="#3f3f46" />
            <rect x="62" y="16" width="22" height="8" rx="1" fill="#3f3f46" />
          </svg>
        );
      case "tech_store":
      case "supermarket":
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            <rect x="16" y="26" width="80" height="34" rx="3" fill="#27272a" stroke="#71717a" strokeWidth="1.5" />
            <rect x="14" y="20" width="84" height="8" rx="2" fill={type === "supermarket" ? "#059669" : "#e4e4e7"} />
            <rect x="24" y="36" width="28" height="18" rx="1" fill="#18181b" stroke="#a1a1aa" strokeWidth="1" />
            <rect x="60" y="36" width="28" height="24" rx="1" fill="#18181b" stroke="#34d399" strokeWidth="1.2" />
          </svg>
        );
      default:
        // Foundry, Refinery, Chemical, Bottlery, Food Plant, Component Plant
        return (
          <svg viewBox="0 0 112 76" className="w-full h-full">
            <rect x="0" y="60" width="112" height="16" fill="#18181b" />
            <polygon points="14,60 14,32 34,22 34,32 54,22 54,32 74,22 74,60" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
            <rect x="78" y="20" width="16" height="40" rx="2" fill="#3f3f46" stroke="#52525b" strokeWidth="1.5" />
            <rect x="22" y="40" width="14" height="12" rx="1" fill={active ? "#fbbf24" : "#18181b"} opacity="0.85" />
            <rect x="44" y="40" width="14" height="12" rx="1" fill={active ? "#34d399" : "#18181b"} opacity="0.85" />
          </svg>
        );
    }
  };

  return (
    <div
      style={{ width: w, height: h }}
      className="rounded-lg bg-[#0b0b0d] border border-zinc-800/90 overflow-hidden shrink-0 flex items-center justify-center relative"
    >
      {renderArt()}
      {active && (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
      )}
    </div>
  );
}
