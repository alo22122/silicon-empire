"use client";

import { useState } from "react";
import {
  BUILDING_DEFS,
  POWER_PLANT_CONFIG,
  QUALITY_TIME_MULTIPLIER,
  SLOT_EXPANSION_COSTS,
  type BuildingType,
} from "@/lib/catalog";
import type { BuildingDto, FullGameState, ItemDto } from "@/types/game";
import { FacilityVisual } from "./FacilityVisual";
import {
  Plus,
  Wrench,
  Play,
  CheckCircle2,
  Clock,
  ArrowUpCircle,
  Sparkles,
  Lock,
  Zap,
  Pause,
} from "lucide-react";

interface CampusTabProps {
  state: FullGameState;
  liveNow: number;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function CampusTab({ state, liveNow, onRefresh, notify }: CampusTabProps) {
  const [buildSlot, setBuildSlot] = useState<number | null>(null);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingDto | null>(null);
  const [prodModalBuilding, setProdModalBuilding] = useState<BuildingDto | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<number>(0);
  const [selectedQuality, setSelectedQuality] = useState<number>(1);
  const [batches, setBatches] = useState<number>(1);
  const [busy, setBusy] = useState(false);

  const slots = Array.from({ length: state.user.max_slots }, (_, i) => {
    return state.buildings.find((b) => b.slot_index === i) || null;
  });

  const nextSlotCost = SLOT_EXPANSION_COSTS[state.user.max_slots + 1];

  async function apiPost(url: string, body: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Error", true);
      else {
        notify(successMsg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function isTechUnlocked(item: ItemDto): boolean {
    const prog = state.researchProgress.find((r) => r.item_id === item.id);
    return Boolean(prog && prog.unlocked_quality >= 1);
  }

  function openProductionModal(b: BuildingDto) {
    const producible = state.items.filter((it) => it.building_type === b.building_type && isTechUnlocked(it));
    if (producible.length === 0) {
      notify("No researched recipes for this facility yet! Visit the Research Tree.", true);
      return;
    }
    setProdModalBuilding(b);
    setSelectedItemId(producible[0].id);
    setSelectedQuality(1);
    setBatches(1);
  }

  function getUnlockedQ(itemId: number): number {
    return state.researchProgress.find((r) => r.item_id === itemId)?.unlocked_quality || 1;
  }

  function getInvQty(itemId: number, minQ = 1): number {
    return state.inventory
      .filter((i) => i.item_id === itemId && i.quality >= minQ)
      .reduce((s, i) => s + i.quantity, 0);
  }

  function formatDuration(sec: number): string {
    if (sec <= 0) return "Ready!";
    if (sec < 60) return `${sec}s`;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m < 60) return `${m}m ${s}s`;
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }

  const activeUpgradeBuilding = selectedBuilding
    ? state.buildings.find((b) => b.id === selectedBuilding.id) || null
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Campus & Production</h2>
          <p className="text-xs text-zinc-400">
            {state.buildings.length} / {state.user.max_slots} plots used · Specialization Bonus: +10% speed per additional building of the same type
          </p>
        </div>

        {state.user.max_slots < 12 && nextSlotCost && (
          <button
            disabled={busy}
            onClick={() =>
              apiPost(
                "/api/buildings",
                { action: "expand_slot" },
                `Land Plot #${state.user.max_slots + 1} unlocked!`
              )
            }
            className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-200 flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            Buy Plot #{state.user.max_slots + 1} (${nextSlotCost.toLocaleString("en-US")})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {slots.map((b, idx) => {
          if (!b) {
            return (
              <div
                key={idx}
                className="rounded-xl border border-dashed border-zinc-800 bg-[#121215]/60 p-5 flex flex-col items-center justify-center min-h-[210px] text-center"
              >
                <span className="text-xs font-mono text-zinc-500 mb-2">PLOT #{idx + 1}</span>
                <p className="text-sm text-zinc-400 mb-4">Empty industrial lot</p>
                <button
                  onClick={() => setBuildSlot(idx)}
                  className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Construct Building
                </button>
              </div>
            );
          }

          const def = BUILDING_DEFS[b.building_type];
          const powerCfg = POWER_PLANT_CONFIG[b.building_type];
          const isPowerPlant = Boolean(powerCfg);
          const isPowerRunning = Boolean(
            isPowerPlant &&
              b.powerState?.active !== false &&
              !b.powerState?.statusMsg?.startsWith("Out of") &&
              !b.powerState?.statusMsg?.startsWith("Waiting")
          );
          const job = state.productionJobs.find((j) => j.building_id === b.id);
          const remaining = job ? Math.max(0, job.end_time - liveNow) : 0;
          const totalDur = job ? Math.max(1, job.end_time - job.start_time) : 1;
          const pct = job ? Math.min(100, Math.round(((totalDur - remaining) / totalDur) * 100)) : 0;
          const isReady = job && remaining <= 0;
          const retailCount = state.retailStock.filter((r) => r.building_id === b.id).length;

          return (
            <div
              key={b.id}
              className="rounded-xl border border-zinc-800 bg-[#141417] p-5 flex flex-col justify-between min-h-[225px]"
            >
              <div>
                <div className="flex items-start gap-3 mb-3">
                  <FacilityVisual type={b.building_type} active={isPowerPlant ? isPowerRunning : Boolean(job)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-semibold text-zinc-100 text-sm">{b.name}</h3>
                          <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 text-zinc-300">
                            Lvl {b.level}/5
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{def?.tier}</p>
                      </div>
                      <button
                        onClick={() => setSelectedBuilding(b)}
                        className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[11px] font-medium flex items-center gap-1 transition cursor-pointer shrink-0"
                      >
                        <Wrench className="w-3 h-3" /> Upgrade
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 text-[10px] font-mono tabular-nums">
                    Speed {(b.bonuses.totalSpeedMultiplier * 100).toFixed(0)}%
                  </span>
                  {b.bonuses.sameTypeCount > 1 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-mono">
                      +{Math.round(b.bonuses.specializationSpeedBonus * 100)}% Spec. ({b.bonuses.sameTypeCount}x)
                    </span>
                  )}
                  {b.bonuses.outputMultiplier > 1 && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px] font-mono">
                      +{Math.round((b.bonuses.outputMultiplier - 1) * 100)}% Output
                    </span>
                  )}
                </div>
              </div>

              {isPowerPlant && powerCfg ? (
                <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono flex items-center gap-1 ${isPowerRunning ? "text-emerald-400" : "text-amber-400"}`}>
                      <Zap className="w-3.5 h-3.5" />
                      {b.powerState?.statusMsg || "Active · Generating"}
                    </span>
                    <span className="font-mono text-zinc-300 text-[11px]">
                      +{Math.round(powerCfg.outputQty * b.bonuses.outputMultiplier)} kWh/cycle
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">{powerCfg.label}</span>
                    <button
                      disabled={busy}
                      onClick={() =>
                        apiPost(
                          "/api/buildings",
                          { action: "toggle_power", buildingId: b.id },
                          b.powerState?.active === false ? `${b.name} activated!` : `${b.name} paused.`
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer shrink-0 ${
                        b.powerState?.active === false
                          ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                          : "bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200"
                      }`}
                    >
                      {b.powerState?.active === false ? <><Play className="w-3 h-3" /> Resume</> : <><Pause className="w-3 h-3" /> Pause</>}
                    </button>
                  </div>
                </div>
              ) : b.building_type === "tech_store" || b.building_type === "supermarket" ? (
                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">
                    {retailCount > 0 ? `${retailCount} active product line(s)` : "Shelves empty"}
                  </span>
                  <span className="text-emerald-400 font-medium">Manage in Storefront tab</span>
                </div>
              ) : job ? (
                <div className="pt-3 border-t border-zinc-800/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-200 font-medium">
                      {job.quantity}× {job.item_name} <span className="text-zinc-300">Q{job.quality}</span>
                    </span>
                    <span className="font-mono text-zinc-300 tabular-nums flex items-center gap-1">
                      <Clock className="w-3 h-3 text-zinc-400" />
                      {formatDuration(remaining)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${isReady ? "bg-emerald-500" : "bg-zinc-200"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {isReady && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        apiPost(
                          "/api/production",
                          { action: "claim", jobId: job.id },
                          `Claimed ${job.quantity}× ${job.item_name} (Q${job.quality})!`
                        )
                      }
                      className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Claim Output
                    </button>
                  )}
                </div>
              ) : (
                <div className="pt-3 border-t border-zinc-800/80">
                  <button
                    onClick={() => openProductionModal(b)}
                    className="w-full py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Start Production
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal: Build New Building */}
      {buildSlot !== null && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#141417] border border-zinc-700 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-zinc-100">
                Construct Building on Plot #{buildSlot + 1}
              </h3>
              <button onClick={() => setBuildSlot(null)} className="text-xs text-zinc-400 hover:text-zinc-200">
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(BUILDING_DEFS) as BuildingType[]).map((bt) => {
                const def = BUILDING_DEFS[bt];
                const matChecks = def.buildMaterials.map((m) => {
                  const it = state.items.find((x) => x.slug === m.itemSlug);
                  const avail = it ? getInvQty(it.id, 1) : 0;
                  return { name: it?.name || m.itemSlug, qty: m.qty, avail, ok: avail >= m.qty };
                });
                const hasAllMats = matChecks.every((m) => m.ok);
                const canAfford = state.user.cash >= def.buildCost && hasAllMats;
                return (
                  <div key={bt} className="p-4 rounded-lg border border-zinc-800 bg-[#0b0b0d] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2.5 mb-2">
                        <FacilityVisual type={bt} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-sm text-zinc-100 truncate">{def.name}</div>
                          <div className="text-[10px] font-mono text-zinc-400">{def.tier}</div>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-400 mb-2">{def.description}</p>
                      <div className="mb-3 space-y-0.5 text-[11px] font-mono">
                        {matChecks.map((m) => (
                          <div key={m.name} className="flex justify-between">
                            <span className="text-zinc-400">{m.name}:</span>
                            <span className={m.ok ? "text-emerald-400" : "text-rose-400"}>
                              {m.avail} / {m.qty}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      disabled={busy || !canAfford}
                      onClick={() => {
                        apiPost(
                          "/api/buildings",
                          { action: "build", buildingType: bt, slotIndex: buildSlot },
                          `${def.name} constructed!`
                        );
                        setBuildSlot(null);
                      }}
                      className="w-full py-2 rounded-lg bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-xs transition cursor-pointer"
                    >
                      Build · ${def.buildCost.toLocaleString("en-US")}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Building Upgrades & Specialized Modules */}
      {activeUpgradeBuilding && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#141417] border border-zinc-700 rounded-xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-zinc-100">{activeUpgradeBuilding.name}</h3>
                <p className="text-xs text-zinc-400">
                  {BUILDING_DEFS[activeUpgradeBuilding.building_type].tier} · Level {activeUpgradeBuilding.level}/5
                </p>
              </div>
              <button
                onClick={() => setSelectedBuilding(null)}
                className="text-xs text-zinc-400 hover:text-zinc-200"
              >
                Close
              </button>
            </div>

            <div className="p-4 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-zinc-100 flex items-center gap-1.5">
                  <ArrowUpCircle className="w-4 h-4 text-zinc-300" />
                  Level Upgrade (Lvl {activeUpgradeBuilding.level} → {Math.min(5, activeUpgradeBuilding.level + 1)})
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">+15% speed & +5% output per level</p>
              </div>
              {activeUpgradeBuilding.level < 5 ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    apiPost(
                      "/api/buildings",
                      { action: "upgrade_level", buildingId: activeUpgradeBuilding.id },
                      `${activeUpgradeBuilding.name} upgraded!`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs cursor-pointer"
                >
                  $
                  {Math.round(
                    BUILDING_DEFS[activeUpgradeBuilding.building_type].buildCost * 0.75 * activeUpgradeBuilding.level
                  ).toLocaleString("en-US")}
                </button>
              ) : (
                <span className="text-xs font-mono text-emerald-400">MAX</span>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Specialized Facility Modules
              </div>
              {BUILDING_DEFS[activeUpgradeBuilding.building_type].upgrades.map((upg) => {
                const curLvl = activeUpgradeBuilding.upgrades[upg.id] || 0;
                const nextCost = Math.round(upg.baseCost * (curLvl + 1));
                return (
                  <div
                    key={upg.id}
                    className="p-3.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">
                        {upg.name}{" "}
                        <span className="font-mono text-amber-400">
                          ({curLvl}/{upg.maxLevel})
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400">{upg.description}</p>
                    </div>
                    {curLvl < upg.maxLevel ? (
                      <button
                        disabled={busy}
                        onClick={() =>
                          apiPost(
                            "/api/buildings",
                            {
                              action: "buy_module",
                              buildingId: activeUpgradeBuilding.id,
                              upgradeId: upg.id,
                            },
                            `Module ${upg.name} installed!`
                          )
                        }
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 cursor-pointer"
                      >
                        ${nextCost.toLocaleString("en-US")}
                      </button>
                    ) : (
                      <span className="text-xs font-mono text-emerald-400">MAX</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Start Production */}
      {prodModalBuilding && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#141417] border border-zinc-700 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-100">
                Start Production · {prodModalBuilding.name}
              </h3>
              <button
                onClick={() => setProdModalBuilding(null)}
                className="text-xs text-zinc-400 hover:text-zinc-200"
              >
                Close
              </button>
            </div>

            {(() => {
              const producible: ItemDto[] = state.items.filter(
                (i) => i.building_type === prodModalBuilding.building_type && isTechUnlocked(i)
              );
              const selectedItem = producible.find((i) => i.id === selectedItemId) || producible[0];
              if (!selectedItem) return <p className="text-xs text-zinc-400">No unlocked recipes.</p>;

              const itemRecipes = state.recipes.filter((r) => r.output_item_id === selectedItem.id);
              const baseOut = itemRecipes.length > 0 ? itemRecipes[0].output_quantity : 20;
              const totalOut = Math.max(
                1,
                Math.round(baseOut * batches * prodModalBuilding.bonuses.outputMultiplier)
              );
              const unlockedQ = getUnlockedQ(selectedItem.id);

              const qTimeMult = QUALITY_TIME_MULTIPLIER[selectedQuality] || 1.0;
              const baseTime = Math.round(selectedItem.production_time_sec * qTimeMult);
              const estDuration = Math.max(
                60,
                Math.round((baseTime * batches) / prodModalBuilding.bonuses.totalSpeedMultiplier)
              );

              return (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">Select Product</label>
                    <select
                      value={selectedItem.id}
                      onChange={(e) => {
                        setSelectedItemId(Number(e.target.value));
                        setSelectedQuality(1);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100"
                    >
                      {producible.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} (Base Price ${it.base_npc_price})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1.5">Quality Tier (unlocked: Q{unlockedQ})</label>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((q) => {
                          const locked = q > unlockedQ;
                          return (
                            <button
                              key={q}
                              type="button"
                              disabled={locked}
                              onClick={() => setSelectedQuality(q)}
                              className={`flex-1 py-1.5 rounded text-xs font-mono border transition ${
                                selectedQuality === q
                                  ? "bg-zinc-100 border-zinc-100 text-zinc-950 font-semibold"
                                  : locked
                                  ? "bg-[#0b0b0d] border-zinc-800 text-zinc-600 cursor-not-allowed"
                                  : "bg-[#0b0b0d] border-zinc-700 text-zinc-300 hover:border-zinc-500"
                              }`}
                            >
                              {locked ? <Lock className="w-3 h-3 mx-auto" /> : `Q${q}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-400 mb-1.5">Batches (1–10)</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={batches}
                        onChange={(e) => setBatches(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100 font-mono"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Expected Output:</span>
                      <span className="font-mono text-emerald-400 font-semibold">
                        {totalOut}× {selectedItem.name} (Q{selectedQuality})
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Estimated Duration:</span>
                      <span className="font-mono text-zinc-200">{formatDuration(estDuration)}</span>
                    </div>

                    {itemRecipes.length > 0 && (
                      <div className="pt-2 border-t border-zinc-800 space-y-1">
                        <span className="text-[11px] text-zinc-400">Required Inputs:</span>
                        {itemRecipes.map((r) => {
                          let qty = r.input_quantity * batches * prodModalBuilding.bonuses.inputEfficiencyMultiplier;
                          if (
                            r.input_slug === "power" &&
                            prodModalBuilding.building_type === "assembly" &&
                            state.gameState.activeEvent.effects.powerUsageMultiplier
                          ) {
                            qty *= state.gameState.activeEvent.effects.powerUsageMultiplier;
                          }
                          const needed = Math.max(1, Math.ceil(qty));
                          const reqQ = r.input_slug === "power" || selectedQuality === 1 ? 1 : selectedQuality;
                          const avail = getInvQty(r.input_item_id, reqQ);
                          const ok = avail >= needed;
                          return (
                            <div key={r.id} className="flex justify-between text-xs font-mono">
                              <span className="text-zinc-300">
                                {r.input_name} (Q{reqQ}+)
                              </span>
                              <span className={ok ? "text-emerald-400" : "text-rose-400"}>
                                {avail} / {needed}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    disabled={busy}
                    onClick={() => {
                      apiPost(
                        "/api/production",
                        {
                          action: "start",
                          buildingId: prodModalBuilding.id,
                          itemId: selectedItem.id,
                          quality: selectedQuality,
                          batches,
                        },
                        `Production started: ${totalOut}× ${selectedItem.name}`
                      );
                      setProdModalBuilding(null);
                    }}
                    className="w-full py-2.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm cursor-pointer"
                  >
                    Start Production Now
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
