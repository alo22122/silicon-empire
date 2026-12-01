"use client";

import { useCallback, useState } from "react";
import { QUALITY_PRICE_MULTIPLIER, RESEARCH_COSTS, TECH_BRANCHES, TECH_TREE_META, type ItemCategory, type TechBranchDef } from "@/lib/catalog";
import type { FullGameState } from "@/types/game";
import { Store, FlaskConical, Coins, Clock, CheckCircle2, Lock, ArrowLeft } from "lucide-react";

interface Props {
  state: FullGameState;
  liveNow: number;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function RetailTab({ state, onRefresh, notify }: Props) {
  const retailBuildings = state.buildings.filter(
    (b) => b.building_type === "tech_store" || b.building_type === "supermarket"
  );
  const endProductsInInv = state.inventory.filter((i) => i.category === "end_product");

  const [selectedStoreId, setSelectedStoreId] = useState<number>(retailBuildings[0]?.id || 0);
  const [selectedInvId, setSelectedInvId] = useState<number>(endProductsInInv[0]?.id || 0);
  const [stockQty, setStockQty] = useState<number>(5);
  const [sellPrice, setSellPrice] = useState<number>(500);
  const [busy, setBusy] = useState(false);

  async function apiPost(body: Record<string, unknown>, msg: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/retail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Error", true);
      else {
        notify(msg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const activeInv = endProductsInInv.find((i) => i.id === selectedInvId) || endProductsInInv[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">Tech Stores (B2C Retail)</h2>
        <p className="text-xs text-zinc-400">
          Stock finished products on your store shelves. Lower prices and higher quality (Q1–Q5) sell faster to consumers.
        </p>
      </div>

      {retailBuildings.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-zinc-800 bg-[#141417] text-center">
          <Store className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
          <p className="text-sm text-zinc-300 font-medium">No Tech Store built yet</p>
          <p className="text-xs text-zinc-400 mt-1">
            Construct a &ldquo;Tech Store&rdquo; on an empty plot in the Campus tab first.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4 h-fit">
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Store className="w-4 h-4 text-zinc-300" /> Stock Store Shelf
            </h3>

            {endProductsInInv.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No end products in warehouse. Assemble smartphones, laptops, or servers first (or buy them on the B2B Exchange).
              </p>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Select Tech Store</label>
                  <select
                    value={selectedStoreId || retailBuildings[0].id}
                    onChange={(e) => setSelectedStoreId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100"
                  >
                    {retailBuildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} (Lvl {b.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Product from Warehouse</label>
                  <select
                    value={activeInv?.id || 0}
                    onChange={(e) => {
                      const inv = endProductsInInv.find((x) => x.id === Number(e.target.value));
                      setSelectedInvId(Number(e.target.value));
                      if (inv) {
                        setSellPrice(Math.round(inv.base_npc_price * (QUALITY_PRICE_MULTIPLIER[inv.quality] || 1)));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100"
                  >
                    {endProductsInInv.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} (Q{i.quality}) · {i.quantity} available
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      max={activeInv?.quantity || 1}
                      value={stockQty}
                      onChange={(e) => setStockQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Retail Price ($)</label>
                    <input
                      type="number"
                      min={1}
                      value={sellPrice}
                      onChange={(e) => setSellPrice(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100 font-mono"
                    />
                  </div>
                </div>

                {activeInv && (
                  <p className="text-[11px] text-zinc-400">
                    Suggested Market Price (Q{activeInv.quality}):{" "}
                    <span className="font-mono text-zinc-200">
                      ${Math.round(activeInv.base_npc_price * (QUALITY_PRICE_MULTIPLIER[activeInv.quality] || 1))}
                    </span>
                  </p>
                )}

                <button
                  disabled={busy || !activeInv}
                  onClick={() =>
                    apiPost(
                      {
                        action: "stock",
                        buildingId: selectedStoreId || retailBuildings[0].id,
                        itemId: activeInv.item_id,
                        quality: activeInv.quality,
                        quantity: Math.min(stockQty, activeInv.quantity),
                        sellPrice,
                      },
                      `Stocked ${stockQty}× ${activeInv.name} in Tech Store!`
                    )
                  }
                  className="w-full py-2.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm cursor-pointer"
                >
                  Place on Shelf
                </button>
              </>
            )}
          </div>

          <div className="lg:col-span-2 space-y-3">
            {state.retailStock.length === 0 ? (
              <div className="p-8 rounded-xl border border-zinc-800 bg-[#141417] text-center text-xs text-zinc-400">
                No products currently stocked in your Tech Stores.
              </div>
            ) : (
              state.retailStock.map((rs) => (
                <div
                  key={rs.id}
                  className="p-4 rounded-xl border border-zinc-800 bg-[#141417] flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-zinc-100">{rs.item_name}</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 text-zinc-200">
                        Q{rs.quality}
                      </span>
                      <span className="text-xs text-zinc-400">· {rs.building_name}</span>
                    </div>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs text-zinc-300 font-mono tabular-nums">
                      <span>Stock: {rs.quantity} units</span>
                      <span>Price: ${rs.sell_price.toFixed(0)}</span>
                      <span>Sold: {rs.sold_total} units</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[11px] text-zinc-400">Register</div>
                      <div className="text-sm font-mono font-semibold text-emerald-400 tabular-nums">
                        ${rs.pending_revenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <button
                      disabled={busy || rs.pending_revenue <= 0}
                      onClick={() => apiPost({ action: "collect", stockId: rs.id }, "Store revenue collected!")}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" /> Collect
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ResearchTab({ state, liveNow, onRefresh, notify }: Props) {
  const [busy, setBusy] = useState(false);
  const [activeBranchId, setActiveBranchId] = useState<TechBranchDef["id"] | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  async function apiPost(body: Record<string, unknown>, msg: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Error", true);
      else {
        notify(msg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const activeJob = state.researchJobs[0];

  const isItemUnlocked = useCallback(
    (slug: string): boolean => {
      const it = state.items.find((x) => x.slug === slug);
      if (!it) return false;
      const prog = state.researchProgress.find((r) => r.item_id === it.id);
      return Boolean(prog && prog.unlocked_quality >= 1);
    },
    [state.items, state.researchProgress]
  );

  const activeBranch = TECH_BRANCHES.find((b) => b.id === activeBranchId) || null;

  // Radial coordinates for nodes around center (430, 330)
  const CX = 430;
  const CY = 330;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            {activeBranch ? `Research · ${activeBranch.name}` : "Research & Technology Hub"}
          </h2>
          <p className="text-xs text-zinc-400">
            {activeBranch
              ? "Click any connected node around the central hub to unlock it or research Q2–Q5."
              : "Select a technology circle below to enter its connected research network."}
          </p>
        </div>

        {activeBranch && (
          <button
            onClick={() => {
              setActiveBranchId(null);
              setSelectedSlug(null);
            }}
            className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All Tech Circles
          </button>
        )}
      </div>

      {activeJob && (
        <div className="p-4 rounded-xl border border-zinc-700 bg-zinc-800/60 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FlaskConical className="w-5 h-5 text-zinc-300" />
            <div>
              <div className="text-sm font-semibold text-zinc-100">
                Active Research:{" "}
                {activeJob.target_quality === 1
                  ? `Unlock ${activeJob.item_name}`
                  : `${activeJob.item_name} → Q${activeJob.target_quality}`}
              </div>
              <div className="text-xs text-zinc-300 font-mono flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {activeJob.end_time <= liveNow ? "Completed!" : `${activeJob.end_time - liveNow}s remaining`}
              </div>
            </div>
          </div>
          {activeJob.end_time <= liveNow && (
            <button
              disabled={busy}
              onClick={() =>
                apiPost({ action: "claim", jobId: activeJob.id }, `Research completed for ${activeJob.item_name}!`)
              }
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Complete Research
            </button>
          )}
        </div>
      )}

      {!activeBranch ? (
        /* LEVEL 1: 4 Connected Category Circles */
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-8 relative overflow-hidden">
          <svg className="hidden md:block pointer-events-none absolute inset-0 w-full h-full" viewBox="0 0 1000 320" preserveAspectRatio="none">
            <line x1="200" y1="160" x2="400" y2="160" stroke="#3f3f46" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="400" y1="160" x2="600" y2="160" stroke="#3f3f46" strokeWidth="2" strokeDasharray="5 4" />
            <line x1="600" y1="160" x2="800" y2="160" stroke="#3f3f46" strokeWidth="2" strokeDasharray="5 4" />
          </svg>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 place-items-center py-4">
            {TECH_BRANCHES.map((branch) => {
              const branchItems = branch.itemSlugs
                .map((s) => state.items.find((x) => x.slug === s))
                .filter((x): x is NonNullable<typeof x> => Boolean(x));
              const unlockedCount = branchItems.filter((it) => isItemUnlocked(it.slug)).length;

              return (
                <button
                  key={branch.id}
                  onClick={() => {
                    setActiveBranchId(branch.id);
                    setSelectedSlug(branch.itemSlugs[0] || null);
                  }}
                  className="w-48 h-48 rounded-full border-2 border-zinc-700 hover:border-zinc-200 bg-[#0b0b0d] hover:bg-zinc-900 flex flex-col items-center justify-center text-center p-5 transition-all cursor-pointer shadow-xl group"
                >
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mb-1">
                    {unlockedCount} / {branchItems.length} Unlocked
                  </span>
                  <span className="text-sm font-semibold text-zinc-100 group-hover:text-white">
                    {branch.name}
                  </span>
                  <span className="text-[11px] text-zinc-400 mt-1.5 leading-snug">{branch.subtitle}</span>
                  <span className="mt-3 text-[10px] font-mono text-zinc-300 underline">Enter Circle →</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* LEVEL 2: Inside Selected Circle — Central Hub + Radial Connected Nodes */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-zinc-800 bg-[#141417] p-4 overflow-x-auto">
            {(() => {
              const branchItems = activeBranch.itemSlugs
                .map((s) => state.items.find((x) => x.slug === s))
                .filter((x): x is NonNullable<typeof x> => Boolean(x));

              const depthMap: Record<string, number> = {};
              const getDepth = (slug: string, seen = new Set<string>()): number => {
                if (depthMap[slug] !== undefined) return depthMap[slug];
                if (seen.has(slug)) return 0;
                seen.add(slug);
                const meta = TECH_TREE_META[slug];
                if (!meta?.reqSlug || !activeBranch.itemSlugs.includes(meta.reqSlug)) {
                  depthMap[slug] = 0;
                  return 0;
                }
                const d = 1 + getDepth(meta.reqSlug, seen);
                depthMap[slug] = d;
                return d;
              };
              branchItems.forEach((it) => getDepth(it.slug));

              const maxDepth = Math.max(0, ...branchItems.map((it) => depthMap[it.slug] || 0));
              const angleMap: Record<string, number> = {};
              const pos: Record<string, { x: number; y: number }> = {};

              for (let d = 0; d <= maxDepth; d++) {
                const ringItems = branchItems
                  .filter((it) => (depthMap[it.slug] || 0) === d)
                  .sort((a, b) => {
                    const pa = TECH_TREE_META[a.slug]?.reqSlug;
                    const pb = TECH_TREE_META[b.slug]?.reqSlug;
                    const aa = pa && angleMap[pa] !== undefined ? angleMap[pa] : 0;
                    const ab = pb && angleMap[pb] !== undefined ? angleMap[pb] : 0;
                    return aa - ab;
                  });
                const r = maxDepth === 0 ? 190 : 125 + (d / maxDepth) * 165;
                const phase = d * 0.22 - Math.PI / 2;
                ringItems.forEach((it, idx) => {
                  const angle = (2 * Math.PI * idx) / Math.max(1, ringItems.length) + phase;
                  angleMap[it.slug] = angle;
                  pos[it.slug] = { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
                });
              }

              return (
                <div className="relative mx-auto" style={{ width: 860, height: 660 }}>
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    {branchItems.map((it) => {
                      const p = pos[it.slug];
                      const meta = TECH_TREE_META[it.slug];
                      const reqInBranch = meta?.reqSlug && pos[meta.reqSlug] ? pos[meta.reqSlug] : null;
                      const from = reqInBranch || { x: CX, y: CY };
                      const unlocked = isItemUnlocked(it.slug);
                      return (
                        <line
                          key={it.slug}
                          x1={from.x}
                          y1={from.y}
                          x2={p.x}
                          y2={p.y}
                          stroke={unlocked ? "#34d399" : "#3f3f46"}
                          strokeWidth={unlocked ? 2.2 : 1.5}
                          strokeDasharray={unlocked ? undefined : "4 3"}
                          opacity={unlocked ? 0.85 : 0.7}
                        />
                      );
                    })}
                  </svg>

                  {/* Center Hub Circle */}
                  <div
                    style={{ left: CX - 60, top: CY - 60, width: 120, height: 120 }}
                    className="absolute rounded-full border-2 border-zinc-200 bg-[#0b0b0d] flex flex-col items-center justify-center text-center p-3 shadow-2xl z-10"
                  >
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">Branch</span>
                    <span className="text-xs font-bold text-zinc-100 leading-tight mt-0.5">{activeBranch.name}</span>
                  </div>

                  {/* Radial Tech Nodes */}
                  {branchItems.map((it) => {
                    const p = pos[it.slug];
                    const unlocked = isItemUnlocked(it.slug);
                    const unlockedQ =
                      state.researchProgress.find((r) => r.item_id === it.id)?.unlocked_quality || 1;
                    const isSel = selectedSlug === it.slug;

                    return (
                      <button
                        key={it.slug}
                        onClick={() => setSelectedSlug(it.slug)}
                        style={{ left: p.x - 54, top: p.y - 26, width: 108, height: 52 }}
                        className={`absolute rounded-xl border px-2 py-1 flex flex-col items-center justify-center text-center transition cursor-pointer z-10 ${
                          isSel
                            ? "bg-zinc-100 border-white text-zinc-950 font-semibold shadow-lg"
                            : unlocked
                            ? "bg-[#0b0b0d] border-emerald-500/50 text-zinc-100 hover:border-emerald-400"
                            : "bg-[#0b0b0d] border-zinc-800 text-zinc-400 hover:border-zinc-600"
                        }`}
                      >
                        <span className="text-[11px] leading-tight line-clamp-2">{it.name}</span>
                        <span className={`text-[9px] font-mono mt-0.5 ${isSel ? "text-zinc-700" : unlocked ? "text-emerald-400" : "text-zinc-500"}`}>
                          {unlocked ? `Q${unlockedQ}/5` : `T${(depthMap[it.slug] || 0) + 1} · Locked`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Selected Node Inspector */}
          <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 h-fit space-y-4">
            {(() => {
              const item = state.items.find((x) => x.slug === selectedSlug) || state.items.find((x) => x.slug === activeBranch.itemSlugs[0]);
              if (!item) return null;
              const unlocked = isItemUnlocked(item.slug);
              const meta = TECH_TREE_META[item.slug];
              const reqItem = meta?.reqSlug ? state.items.find((x) => x.slug === meta.reqSlug) : null;
              const reqMet = !reqItem || isItemUnlocked(reqItem.slug);
              const unlockedQ = state.researchProgress.find((r) => r.item_id === item.id)?.unlocked_quality || 1;
              const nextQ = unlockedQ + 1;
              const qCfg = RESEARCH_COSTS[nextQ];

              return (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-zinc-100">{item.name}</h3>
                    {unlocked ? (
                      <span className="px-2 py-0.5 text-xs font-mono rounded bg-emerald-500/15 text-emerald-300">
                        Q{unlockedQ}/5
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-xs font-mono rounded bg-zinc-800 text-zinc-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400">{item.description}</p>
                  <div className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Base Value:</span>
                      <span className="text-emerald-400">${item.base_npc_price}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Prerequisite:</span>
                      <span className={reqMet ? "text-emerald-400" : "text-rose-400"}>
                        {reqItem ? reqItem.name : "None (Base Tech)"}
                      </span>
                    </div>
                  </div>

                  {!unlocked && meta ? (
                    <button
                      disabled={busy || !reqMet || Boolean(activeJob)}
                      onClick={() => apiPost({ action: "unlock_tech", itemId: item.id }, `Unlocking ${item.name}!`)}
                      className="w-full py-2.5 rounded-lg bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-xs cursor-pointer"
                    >
                      Unlock Technology · ${meta.unlockCost.toLocaleString("en-US")}
                    </button>
                  ) : item.category !== "raw" && unlockedQ < 5 && qCfg ? (
                    <button
                      disabled={busy || Boolean(activeJob)}
                      onClick={() =>
                        apiPost({ action: "start", itemId: item.id }, `Started Q${nextQ} research for ${item.name}!`)
                      }
                      className="w-full py-2.5 rounded-lg bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-xs cursor-pointer"
                    >
                      Research Quality Q{nextQ} · ${qCfg.cost.toLocaleString("en-US")}
                    </button>
                  ) : (
                    <div className="text-xs font-mono text-emerald-400">
                      {item.category === "raw" ? "Ready for extraction" : "Max Quality (Q5) reached"}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
