"use client";

import { useState } from "react";
import type { FullGameState } from "@/types/game";
import { DAILY_EVENTS } from "@/lib/catalog";
import { ShieldCheck, DollarSign, PackagePlus, Unlock, FastForward, Sparkles, RotateCcw, CheckCircle2 } from "lucide-react";

interface AdminTabProps {
  state: FullGameState;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function AdminTab({ state, onRefresh, notify }: AdminTabProps) {
  const [busy, setBusy] = useState(false);

  async function adminPost(body: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Admin action failed.", true);
      else {
        notify(successMsg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="w-5 h-5 text-amber-400" />
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Admin Sandbox & Testing Console</h2>
          <p className="text-xs text-zinc-400">
            Exclusive to the <span className="font-mono text-zinc-200">@admin</span> account. Test economy loops, power plants, tech tree, and events.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <DollarSign className="w-4 h-4 text-emerald-400" /> Cash Injection
          </div>
          <p className="text-xs text-zinc-400">Grant instant capital to test building construction, upgrades, and B2B orders.</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "add_cash", amount: 100000 }, "Added +$100,000!")}
              className="py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
            >
              +$100,000
            </button>
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "add_cash", amount: 1000000 }, "Added +$1,000,000!")}
              className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer"
            >
              +$1,000,000
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <PackagePlus className="w-4 h-4 text-amber-400" /> Warehouse & Tech Boost
          </div>
          <p className="text-xs text-zinc-400">Grant +100 of every item (Q1) or unlock the entire 4-tier Research Tree at Q5.</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "grant_all_items", qty: 100 }, "Granted +100 of all items!")}
              className="py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
            >
              +100 All Items
            </button>
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "unlock_all_tech" }, "All technologies unlocked at Q5!")}
              className="py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" /> Unlock All Q5
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <FastForward className="w-4 h-4 text-zinc-300" /> Time & Job Control
          </div>
          <p className="text-xs text-zinc-400">Fast-forward virtual time to test always-active power plants, retail sales, and jobs.</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "finish_jobs" }, "All active jobs completed!")}
              className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3 h-3" /> Finish Jobs
            </button>
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "advance_time", seconds: 3600 }, "Advanced clock +1 Hour!")}
              className="py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold text-[11px] cursor-pointer"
            >
              +1 Hour
            </button>
            <button
              disabled={busy}
              onClick={() => adminPost({ action: "advance_time", seconds: 86400 }, "Advanced clock +24 Hours!")}
              className="py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold text-[11px] cursor-pointer"
            >
              +24 Hours
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <Sparkles className="w-4 h-4 text-amber-400" /> Trigger Daily Event
          </div>
          <div className="flex flex-wrap gap-2">
            {DAILY_EVENTS.map((ev) => (
              <button
                key={ev.slug}
                disabled={busy}
                onClick={() => adminPost({ action: "trigger_event", slug: ev.slug }, `Event switched to "${ev.title}"!`)}
                className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                  state.gameState.activeEvent.slug === ev.slug
                    ? "bg-zinc-100 text-zinc-950 border-white font-semibold"
                    : "bg-[#0b0b0d] text-zinc-300 border-zinc-800 hover:border-zinc-600"
                }`}
              >
                {ev.title}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <RotateCcw className="w-4 h-4 text-rose-400" /> Reset Testing State
          </div>
          <p className="text-xs text-zinc-400">Reset claimed corporate milestones to re-test the progression & reward flow.</p>
          <button
            disabled={busy}
            onClick={() => adminPost({ action: "reset_milestones" }, "Milestones reset!")}
            className="px-4 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium cursor-pointer"
          >
            Reset Milestones
          </button>
        </div>
      </div>
    </div>
  );
}
