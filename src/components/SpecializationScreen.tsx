"use client";

import { useState } from "react";
import { SPECIALIZATIONS, type SpecializationId } from "@/lib/catalog";
import type { FullGameState } from "@/types/game";
import { Cpu, CheckCircle2, ArrowRight } from "lucide-react";

interface Props {
  state: FullGameState;
  onComplete: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function SpecializationScreen({ state, onComplete, notify }: Props) {
  const [selected, setSelected] = useState<SpecializationId>("agri_food");
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      const res = await fetch("/api/specialization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ specialization: selected }),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Error", true);
      else {
        notify(`Specialization confirmed: ${SPECIALIZATIONS[selected].name}!`);
        onComplete();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-zinc-100 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full bg-[#141417] border border-zinc-800 rounded-2xl p-7 space-y-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-100">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-zinc-100">
              Welcome, {state.user.company_name}
            </h1>
            <p className="text-xs text-zinc-400">
              Choose your Corporate Specialization before entering HQ. It unlocks your starter Tier 1 technologies and grants a permanent sector bonus.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(Object.keys(SPECIALIZATIONS) as SpecializationId[]).map((sid) => {
            const sp = SPECIALIZATIONS[sid];
            const active = selected === sid;
            const unlockedNames = sp.unlockedSlugs
              .map((slug) => state.items.find((i) => i.slug === slug)?.name || slug)
              .join(", ");

            return (
              <button
                key={sid}
                type="button"
                onClick={() => setSelected(sid)}
                className={`p-4 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-3 ${
                  active
                    ? "bg-zinc-800/90 border-zinc-100"
                    : "bg-[#0b0b0d] border-zinc-800 hover:border-zinc-600"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-100">{sp.name}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{sp.tagline}</p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-zinc-800/80 text-[11px]">
                  <div className="font-mono text-emerald-400">{sp.bonusText}</div>
                  <div className="text-zinc-300">
                    <span className="text-zinc-500">Tier 1 Unlocks:</span> {unlockedNames}
                  </div>
                  <div className="font-mono text-zinc-400">
                    Starting Capital: ${sp.startingCash.toLocaleString("en-US")}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          disabled={busy}
          onClick={confirm}
          className="w-full py-3 rounded-xl bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {busy ? "Initializing HQ..." : `Enter Executive HQ as ${SPECIALIZATIONS[selected].name}`}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
