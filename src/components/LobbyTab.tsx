"use client";

import { useState } from "react";
import type { FullGameState } from "@/types/game";
import { MILESTONES, SPECIALIZATIONS } from "@/lib/catalog";
import { Factory, FlaskConical, ArrowLeftRight, Store, FileCheck2, Package, CheckCircle2, ArrowRight, Trophy } from "lucide-react";

type TabId = "lobby" | "campus" | "research" | "inventory" | "retail" | "market" | "contracts" | "finance" | "community";

interface LobbyTabProps {
  state: FullGameState;
  liveNow: number;
  onNavigate: (tab: TabId) => void;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function LobbyTab({ state, liveNow, onNavigate, onRefresh, notify }: LobbyTabProps) {
  const [busy, setBusy] = useState(false);
  const readyJobs = state.productionJobs.filter((j) => j.end_time <= liveNow).length;
  const pendingRetail = state.retailStock.reduce((s, r) => s + r.pending_revenue, 0);

  // Tutorial progress derived from live company state
  const stepProd =
    state.productionJobs.length > 0 || state.transactions.some((t) => t.type === "production");
  const stepTech = state.researchProgress.length > 0 || state.researchJobs.length > 0;
  const stepMarket = state.transactions.some((t) => t.type.startsWith("market_") || t.type === "npc_buy");
  const stepUpgrade = state.buildings.some((b) => b.level > 1 || Object.keys(b.upgrades || {}).length > 0);
  const doneCount = [stepProd, stepTech, stepMarket, stepUpgrade].filter(Boolean).length;

  const nw = state.netWorthBreakdown || {
    cash: state.user.cash,
    buildingsValue: 0,
    inventoryValue: 0,
    netWorth: Math.round(state.user.cash),
  };
  const totalAssets = Math.max(1, nw.cash + nw.buildingsValue + nw.inventoryValue);
  const cashPct = Math.round((nw.cash / totalAssets) * 100);
  const bldgPct = Math.round((nw.buildingsValue / totalAssets) * 100);
  const invPct = Math.max(0, 100 - cashPct - bldgPct);

  const powerCount = state.buildings.filter((b) =>
    ["power_plant", "gas_oil_plant", "solar_array"].includes(b.building_type)
  ).length;
  const techCount = state.researchProgress.filter((r) => r.unlocked_quality >= 1).length;
  const tradeCount = state.transactions.filter(
    (t) => t.type.startsWith("market_") || t.type === "npc_buy" || t.type === "contract"
  ).length;

  const milestoneReady: Record<string, boolean> = {
    m1_spark: powerCount >= 1,
    m2_industrialist: state.buildings.length >= 3 && nw.netWorth >= 150000,
    m3_supply: techCount >= 6 && tradeCount >= 1,
    m4_retail: state.retailStock.length >= 1,
    m5_conglomerate: state.buildings.length >= 5 && nw.netWorth >= 1000000,
    m6_oligarch: state.buildings.length >= 8 && nw.netWorth >= 5000000 && Boolean(state.mySyndicateId),
  };

  async function claimMilestone(milestoneId: string, title: string, reward: number) {
    setBusy(true);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim_milestone", milestoneId }),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Failed to claim milestone.", true);
      else {
        notify(`Milestone "${title}" claimed! +$${reward.toLocaleString("en-US")}`);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function chooseSpecialization(specId: string, name: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/specialization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ specialization: specId }),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Failed to unlock specialization.", true);
      else {
        notify(`Specialization "${name}" activated! +$15,000 bonus & Tier 1 techs unlocked!`);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const hasStore = state.buildings.some((b) => b.building_type === "supermarket" || b.building_type === "tech_store");
  const hasStockedStore = state.retailStock.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100">Executive HQ — {state.user.company_name}</h1>
        <p className="text-xs text-zinc-400">
          Corporate command lobby. Start as a Store Owner, unlock your Specialization, and ascend to Global Oligarch.
        </p>
      </div>

      {/* Store-Owner First Goal -> Unlock Specialization */}
      {state.user.specialization === "store_owner" && (
        <div className="rounded-xl border border-amber-400/50 bg-[#141417] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-amber-300">
                Phase 1 · Store Owner Origin — Get Your Store Running!
              </h2>
              <p className="text-xs text-zinc-300 mt-0.5">
                Build a Supermarket or Electronics Megastore (Cash-Only), buy wholesale goods on the B2B Exchange, and stock your shelves to unlock your Corporate Specialization (+$15,000 bonus).
              </p>
            </div>
            <div className="flex gap-2">
              {!hasStore && (
                <button
                  onClick={() => onNavigate("campus")}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
                >
                  1. Build Store
                </button>
              )}
              {hasStore && !hasStockedStore && (
                <button
                  onClick={() => onNavigate("market")}
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
                >
                  2. Buy Stock & Open Storefront
                </button>
              )}
            </div>
          </div>

          {hasStockedStore ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-zinc-800">
              {Object.values(SPECIALIZATIONS).map((sp) => (
                <div key={sp.id} className="p-3.5 rounded-lg bg-[#0b0b0d] border border-zinc-700 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">{sp.name}</div>
                    <div className="text-[11px] text-emerald-400 mt-0.5">{sp.tagline}</div>
                    <div className="text-[10px] text-zinc-400 mt-1">
                      Unlocks: {sp.unlockedSlugs.join(", ")}
                    </div>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => chooseSpecialization(sp.id, sp.name)}
                    className="w-full py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-[11px] cursor-pointer"
                  >
                    Choose {sp.name}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[11px] font-mono text-zinc-400">
              Progress: {hasStore ? "✓ Store Built" : "○ Build a Store in Campus"} →{" "}
              {hasStockedStore ? "✓ Store Stocked" : "○ Buy goods in B2B Exchange & stock in Storefront"} → ○ Unlock Specialization
            </div>
          )}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-4">
          <div className="text-xs text-zinc-400">Net Worth</div>
          <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums mt-1">
            ${nw.netWorth.toLocaleString("en-US")}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden flex">
            <div style={{ width: `${cashPct}%` }} className="bg-emerald-500" title="Cash" />
            <div style={{ width: `${bldgPct}%` }} className="bg-amber-400" title="Facilities" />
            <div style={{ width: `${invPct}%` }} className="bg-zinc-300" title="Warehouse" />
          </div>
          <div className="text-[10px] font-mono text-zinc-500 mt-1">
            Cash {cashPct}% · Plants {bldgPct}% · Stock {invPct}%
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

      {/* Corporate Goals & Milestones */}
      <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Corporate Goals — Road to Global Oligarch ({state.claimedMilestones?.length || 0}/{MILESTONES.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">Goal: $5,000,000 Net Worth</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {MILESTONES.map((m) => {
            const claimed = state.claimedMilestones?.includes(m.id);
            const ready = milestoneReady[m.id];
            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-lg bg-[#0b0b0d] border flex flex-col justify-between gap-2 ${
                  claimed ? "border-emerald-500/40 opacity-80" : ready ? "border-amber-400/60" : "border-zinc-800"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-100">{m.title}</span>
                    <span className="text-[10px] font-mono text-emerald-400">+${m.rewardCash.toLocaleString("en-US")}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">{m.description}</p>
                </div>
                {claimed ? (
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Rank Unlocked: {m.rankTitle}
                  </span>
                ) : (
                  <button
                    disabled={busy || !ready}
                    onClick={() => claimMilestone(m.id, m.title, m.rewardCash)}
                    className="w-full py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-[11px] cursor-pointer"
                  >
                    {ready ? "Claim Reward" : "In Progress"}
                  </button>
                )}
              </div>
            );
          })}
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
