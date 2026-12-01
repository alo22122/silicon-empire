"use client";

import type { FullGameState } from "@/types/game";
import { Factory, FlaskConical, ArrowLeftRight, Store, FileCheck2, Package, CheckCircle2, ArrowRight } from "lucide-react";

type TabId = "lobby" | "campus" | "research" | "inventory" | "retail" | "market" | "contracts" | "finance" | "community";

interface LobbyTabProps {
  state: FullGameState;
  liveNow: number;
  onNavigate: (tab: TabId) => void;
}

export function LobbyTab({ state, liveNow, onNavigate }: LobbyTabProps) {
  const readyJobs = state.productionJobs.filter((j) => j.end_time <= liveNow).length;
  const pendingRetail = state.retailStock.reduce((s, r) => s + r.pending_revenue, 0);

  // Tutorial progress derived from live company state
  const stepProd = state.productionJobs.length > 0 || state.inventory.length > 3;
  const stepTech = state.researchProgress.length > 0 || state.researchJobs.length > 0;
  const stepMarket = state.transactions.some((t) => t.type.startsWith("market_") || t.type === "npc_buy");
  const stepUpgrade = state.buildings.some((b) => b.level > 1 || Object.keys(b.upgrades || {}).length > 0);
  const doneCount = [stepProd, stepTech, stepMarket, stepUpgrade].filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Executive HQ — {state.user.company_name}</h1>
        <p className="text-xs text-zinc-400">
          Corporate command lobby. Manage your supply chain from raw materials to global consumer retail.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-4">
          <div className="text-xs text-zinc-400">Corporate Cash</div>
          <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums mt-1">
            ${state.user.cash.toLocaleString("en-US", { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-4">
          <div className="text-xs text-zinc-400">Facilities & Land Plots</div>
          <div className="text-xl font-mono font-semibold text-zinc-100 tabular-nums mt-1">
            {state.buildings.length} / {state.user.max_slots}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-4">
          <div className="text-xs text-zinc-400">Active Production</div>
          <div className="text-xl font-mono font-semibold text-zinc-100 tabular-nums mt-1">
            {state.productionJobs.length}{" "}
            <span className="text-xs text-zinc-400 font-normal">({readyJobs} ready)</span>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-4">
          <div className="text-xs text-zinc-400">Store Cash Register</div>
          <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums mt-1">
            ${pendingRetail.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Interactive Tutorial Checklist */}
      <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Executive Onboarding Tutorial ({doneCount}/4 completed)
          </h2>
          <p className="text-xs text-zinc-400">
            New to Oligarchia? Complete these 4 core steps to launch your supply chain:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              done: stepProd,
              label: "1. Start your first production in a Power Plant or Mine",
              tab: "campus" as TabId,
              cta: "Go to Campus",
            },
            {
              done: stepTech,
              label: "2. Unlock a Tier 2 technology in the Research Tree",
              tab: "research" as TabId,
              cta: "Open Tech Tree",
            },
            {
              done: stepMarket,
              label: "3. Trade on the B2B Exchange or buy from NPC Wholesale",
              tab: "market" as TabId,
              cta: "Open Exchange",
            },
            {
              done: stepUpgrade,
              label: "4. Upgrade a building level or install a specialized module",
              tab: "campus" as TabId,
              cta: "Upgrade Building",
            },
          ].map((s, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-lg bg-[#0b0b0d] border flex items-center justify-between gap-3 text-xs ${
                s.done ? "border-emerald-500/35" : "border-zinc-800"
              }`}
            >
              <span className="text-zinc-200">{s.label}</span>
              {s.done ? (
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px] flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3 h-3" /> DONE
                </span>
              ) : (
                <button
                  onClick={() => onNavigate(s.tab)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
                >
                  {s.cta}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Department Navigation */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-100 mb-3">Departments</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              tab: "campus" as TabId,
              title: "Campus & Production",
              desc: "Build factories, upgrade building levels & modules, and run production lines.",
              icon: <Factory className="w-4 h-4 text-zinc-300" />,
              primary: true,
            },
            {
              tab: "research" as TabId,
              title: "Research Tree (Tech & Q1–Q5)",
              desc: "Unlock Tier 2–4 technologies step-by-step and upgrade item quality.",
              icon: <FlaskConical className="w-4 h-4 text-zinc-300" />,
              primary: true,
            },
            {
              tab: "market" as TabId,
              title: "B2B Exchange & NPC Wholesale",
              desc: "Trade with players & AI corps, or buy emergency stock from NPCs (+75%).",
              icon: <ArrowLeftRight className="w-4 h-4 text-zinc-300" />,
              primary: true,
            },
            {
              tab: "retail" as TabId,
              title: "Tech Stores (B2C Retail)",
              desc: "Stock finished smartphones, laptops & servers to sell directly to consumers.",
              icon: <Store className="w-4 h-4 text-zinc-300" />,
            },
            {
              tab: "contracts" as TabId,
              title: "NPC Bulk Contracts",
              desc: "Deliver high-volume government & datacenter tenders for major payouts.",
              icon: <FileCheck2 className="w-4 h-4 text-zinc-300" />,
            },
            {
              tab: "inventory" as TabId,
              title: "Warehouse & Value Chain",
              desc: "Inspect your inventory by quality and view full 4-tier crafting recipes.",
              icon: <Package className="w-4 h-4 text-zinc-300" />,
            },
          ].map((d) => (
            <div key={d.tab} className="rounded-xl border border-zinc-800 bg-[#141417] p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-semibold text-sm text-zinc-100 mb-1">
                  {d.icon} {d.title}
                </div>
                <p className="text-xs text-zinc-400">{d.desc}</p>
              </div>
              <button
                onClick={() => onNavigate(d.tab)}
                className={`w-full py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  d.primary
                    ? "bg-zinc-100 hover:bg-white text-zinc-950 font-semibold"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium"
                }`}
              >
                Open {d.title.split(" ")[0]} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
