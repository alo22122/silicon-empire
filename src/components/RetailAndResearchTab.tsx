"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BUILDING_DEFS, QUALITY_PRICE_MULTIPLIER, RESEARCH_COSTS, TECH_TREE_META, type ItemCategory, type SectorType } from "@/lib/catalog";
import type { FullGameState } from "@/types/game";
import { Store, FlaskConical, Coins, Clock, CheckCircle2, Lock } from "lucide-react";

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
  const [sectorFilter, setSectorFilter] = useState<"all" | SectorType>("all");
  const [lines, setLines] = useState<Array<{ x1: number; y1: number; x2: number; y2: number; unlocked: boolean }>>([]);
  const treeRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});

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
  const tiers: Array<{ cat: ItemCategory; title: string; subtitle: string }> = [
    { cat: "raw", title: "Tier 1 · Base Resources", subtitle: "Unlocked from start" },
    { cat: "intermediate", title: "Tier 2 · Refining & Food", subtitle: "Requires Tier 1" },
    { cat: "component", title: "Tier 3 · Components", subtitle: "Requires Tier 2" },
    { cat: "end_product", title: "Tier 4 · End Products", subtitle: "Requires Tier 3" },
  ];

  const isItemUnlocked = useCallback(
    (slug: string, cat: ItemCategory): boolean => {
      if (cat === "raw") return true;
      const it = state.items.find((x) => x.slug === slug);
      if (!it) return false;
      const prog = state.researchProgress.find((r) => r.item_id === it.id);
      return Boolean(prog && prog.unlocked_quality >= 1);
    },
    [state.items, state.researchProgress]
  );

  const getItemSector = useCallback((item: { slug: string; building_type: string }): SectorType => {
    if (TECH_TREE_META[item.slug]) return TECH_TREE_META[item.slug].sector;
    return BUILDING_DEFS[item.building_type as keyof typeof BUILDING_DEFS]?.sector || "tech";
  }, []);

  const computeLines = useCallback(() => {
    const container = treeRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const nextLines: Array<{ x1: number; y1: number; x2: number; y2: number; unlocked: boolean }> = [];

    for (const item of state.items) {
      const meta = TECH_TREE_META[item.slug];
      if (!meta?.reqSlug) continue;
      const fromEl = nodeRefs.current[meta.reqSlug];
      const toEl = nodeRefs.current[item.slug];
      if (!fromEl || !toEl) continue;

      const fRect = fromEl.getBoundingClientRect();
      const tRect = toEl.getBoundingClientRect();
      nextLines.push({
        x1: fRect.right - cRect.left,
        y1: fRect.top + fRect.height / 2 - cRect.top,
        x2: tRect.left - cRect.left,
        y2: tRect.top + tRect.height / 2 - cRect.top,
        unlocked: isItemUnlocked(item.slug, item.category),
      });
    }
    setLines(nextLines);
  }, [state.items, isItemUnlocked]);

  useEffect(() => {
    const id = setTimeout(computeLines, 40);
    window.addEventListener("resize", computeLines);
    return () => {
      clearTimeout(id);
      window.removeEventListener("resize", computeLines);
    };
  }, [computeLines, sectorFilter, state.researchProgress]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Research & Technology Tree</h2>
          <p className="text-xs text-zinc-400">
            Unlock technologies across Energy & Metals, Food & Agriculture, and Semiconductors, then upgrade Quality (Q1 → Q5).
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All Sectors"],
              ["energy_metals", "Energy & Metals"],
              ["food_agri", "Food & Agri"],
              ["tech", "Semiconductors & Tech"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSectorFilter(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border transition ${
                sectorFilter === id
                  ? "bg-zinc-100 border-zinc-100 text-zinc-950 font-semibold"
                  : "bg-[#141417] border-zinc-800 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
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

      {/* Visual Connected Tech Tree */}
      <div className="overflow-x-auto pb-2">
        <div ref={treeRef} className="relative min-w-[980px] grid grid-cols-4 gap-8">
          <svg className="pointer-events-none absolute inset-0 w-full h-full z-0">
            {lines.map((l, idx) => {
              const mx = (l.x1 + l.x2) / 2;
              return (
                <path
                  key={idx}
                  d={`M ${l.x1} ${l.y1} C ${mx} ${l.y1}, ${mx} ${l.y2}, ${l.x2} ${l.y2}`}
                  fill="none"
                  stroke={l.unlocked ? "#34d399" : "#3f3f46"}
                  strokeWidth={l.unlocked ? 2 : 1.5}
                  strokeDasharray={l.unlocked ? undefined : "4 3"}
                  opacity={l.unlocked ? 0.75 : 0.65}
                />
              );
            })}
          </svg>

          {tiers.map((t) => {
            const tierItems = state.items.filter(
              (i) => i.category === t.cat && (sectorFilter === "all" || getItemSector(i) === sectorFilter)
            );
            return (
              <div key={t.cat} className="relative z-10 rounded-xl border border-zinc-800 bg-[#141417]/95 p-4 space-y-3">
                <div>
                  <div className="text-sm font-semibold text-zinc-100">{t.title}</div>
                  <div className="text-[11px] text-zinc-400">{t.subtitle}</div>
                </div>

                <div className="space-y-2.5">
                  {tierItems.map((item) => {
                    const unlocked = isItemUnlocked(item.slug, item.category);
                    const meta = TECH_TREE_META[item.slug];
                    const reqItem = meta?.reqSlug ? state.items.find((x) => x.slug === meta.reqSlug) : null;
                    const reqMet = !reqItem || isItemUnlocked(reqItem.slug, reqItem.category);
                    const unlockedQ =
                      state.researchProgress.find((r) => r.item_id === item.id)?.unlocked_quality || 1;
                    const nextQ = unlockedQ + 1;
                    const qCfg = RESEARCH_COSTS[nextQ];

                    return (
                      <div
                        key={item.id}
                        ref={(el) => {
                          nodeRefs.current[item.slug] = el;
                        }}
                        className={`p-3 rounded-lg border bg-[#0b0b0d] space-y-2 ${
                          unlocked ? "border-zinc-700" : "border-zinc-800/70 opacity-80"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-100">{item.name}</span>
                          {unlocked ? (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-emerald-500/15 text-emerald-300">
                              Q{unlockedQ}/5
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 text-zinc-400 flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" /> Locked
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-zinc-400">
                          {reqItem ? `Requires: ${reqItem.name}` : "Base Technology"}
                        </div>

                        {!unlocked && meta ? (
                          <button
                            disabled={busy || !reqMet || Boolean(activeJob)}
                            onClick={() =>
                              apiPost({ action: "unlock_tech", itemId: item.id }, `Unlocking ${item.name}!`)
                            }
                            className="w-full py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-xs cursor-pointer"
                          >
                            Unlock · ${meta.unlockCost.toLocaleString("en-US")}
                          </button>
                        ) : item.category !== "raw" && unlockedQ < 5 && qCfg ? (
                          <button
                            disabled={busy || Boolean(activeJob)}
                            onClick={() =>
                              apiPost(
                                { action: "start", itemId: item.id },
                                `Started Q${nextQ} research for ${item.name}!`
                              )
                            }
                            className="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:text-zinc-500 text-zinc-100 text-xs font-medium cursor-pointer"
                          >
                            Research Q{nextQ} · ${qCfg.cost.toLocaleString("en-US")}
                          </button>
                        ) : (
                          <div className="text-[11px] font-mono text-zinc-500">
                            {item.category === "raw" ? "Ready for extraction" : "Max Quality (Q5)"}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
