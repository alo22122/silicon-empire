"use client";

import { useState } from "react";
import { QUALITY_PRICE_MULTIPLIER, RESEARCH_COSTS } from "@/lib/catalog";
import type { FullGameState } from "@/types/game";
import { Store, FlaskConical, Coins, Clock, CheckCircle2 } from "lucide-react";

interface Props {
  state: FullGameState;
  liveNow: number;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function RetailTab({ state, onRefresh, notify }: Props) {
  const retailBuildings = state.buildings.filter((b) => b.building_type === "retail_store");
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
      if (!res.ok) notify(data.error || "Fehler", true);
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
        <h2 className="text-lg font-semibold text-slate-100">Tech-Stores (Einzelhandel B2C)</h2>
        <p className="text-xs text-slate-400">
          Bestücke deine Stores mit Endprodukten. Je fairer der Preis und je höher die Qualität (Q1–Q5), desto schneller kaufen Konsumenten deine Regale leer.
        </p>
      </div>

      {retailBuildings.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-800 bg-[#131a24] text-center">
          <Store className="w-8 h-8 text-slate-500 mx-auto mb-2" />
          <p className="text-sm text-slate-300 font-medium">Noch kein Tech-Store gebaut</p>
          <p className="text-xs text-slate-400 mt-1">
            Errichte zuerst einen „Tech-Store“ auf einem freien Bauplatz im Firmengelände.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Stock Form */}
          <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5 space-y-4 h-fit">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Store className="w-4 h-4 text-sky-400" /> Regal bestücken
            </h3>

            {endProductsInInv.length === 0 ? (
              <p className="text-xs text-slate-400">
                Keine Endprodukte im Lager. Produziere zuerst Smartphones, Laptops oder Server in einer Montagehalle (oder kaufe sie an der Börse).
              </p>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tech-Store wählen</label>
                  <select
                    value={selectedStoreId || retailBuildings[0].id}
                    onChange={(e) => setSelectedStoreId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm text-slate-100"
                  >
                    {retailBuildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} (Lvl {b.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Endprodukt aus Lager</label>
                  <select
                    value={activeInv?.id || 0}
                    onChange={(e) => {
                      const inv = endProductsInInv.find((x) => x.id === Number(e.target.value));
                      setSelectedInvId(Number(e.target.value));
                      if (inv) {
                        setSellPrice(Math.round(inv.base_npc_price * (QUALITY_PRICE_MULTIPLIER[inv.quality] || 1)));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm text-slate-100"
                  >
                    {endProductsInInv.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} (Q{i.quality}) · {i.quantity} verfügbar
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Menge</label>
                    <input
                      type="number"
                      min={1}
                      max={activeInv?.quantity || 1}
                      value={stockQty}
                      onChange={(e) => setStockQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm text-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Verkaufspreis ($)</label>
                    <input
                      type="number"
                      min={1}
                      value={sellPrice}
                      onChange={(e) => setSellPrice(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm text-slate-100 font-mono"
                    />
                  </div>
                </div>

                {activeInv && (
                  <p className="text-[11px] text-slate-400">
                    Empfohlener Marktpreis (Q{activeInv.quality}):{" "}
                    <span className="font-mono text-slate-200">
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
                      `${stockQty}× ${activeInv.name} in den Tech-Store gelegt!`
                    )
                  }
                  className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium cursor-pointer"
                >
                  Ins Regal legen
                </button>
              </>
            )}
          </div>

          {/* Active Retail Shelves */}
          <div className="lg:col-span-2 space-y-3">
            {state.retailStock.length === 0 ? (
              <div className="p-8 rounded-xl border border-slate-800 bg-[#131a24] text-center text-xs text-slate-400">
                Aktuell liegen keine Produkte in deinen Tech-Stores.
              </div>
            ) : (
              state.retailStock.map((rs) => (
                <div
                  key={rs.id}
                  className="p-4 rounded-xl border border-slate-800 bg-[#131a24] flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-100">{rs.item_name}</span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-sky-500/15 text-sky-300">
                        Q{rs.quality}
                      </span>
                      <span className="text-xs text-slate-400">· {rs.building_name}</span>
                    </div>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-300 font-mono tabular-nums">
                      <span>Bestand: {rs.quantity} Stk</span>
                      <span>Preis: ${rs.sell_price.toFixed(0)}</span>
                      <span>Verkauft: {rs.sold_total} Stk</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">Kasse</div>
                      <div className="text-sm font-mono font-semibold text-emerald-400 tabular-nums">
                        ${rs.pending_revenue.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <button
                      disabled={busy || rs.pending_revenue <= 0}
                      onClick={() =>
                        apiPost({ action: "collect", stockId: rs.id }, "Umsatz aus Kasse verbucht!")
                      }
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" /> Kassieren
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

  async function apiPost(body: Record<string, unknown>, msg: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Fehler", true);
      else {
        notify(msg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const activeJob = state.researchJobs[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Forschung & Qualität (Q1–Q5)</h2>
        <p className="text-xs text-slate-400">
          Erforsche höhere Qualitätsstufen für einzelne Items. Höhere Qualität erzielt bis zu 2,5× höhere Preise im Tech-Store und erfüllt anspruchsvolle NPC-Aufträge.
        </p>
      </div>

      {activeJob && (
        <div className="p-4 rounded-xl border border-sky-500/40 bg-sky-500/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FlaskConical className="w-5 h-5 text-sky-400" />
            <div>
              <div className="text-sm font-semibold text-slate-100">
                Aktive Forschung: {activeJob.item_name} → Q{activeJob.target_quality}
              </div>
              <div className="text-xs text-slate-300 font-mono flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {activeJob.end_time <= liveNow
                  ? "Abgeschlossen!"
                  : `Noch ${activeJob.end_time - liveNow} Sekunden`}
              </div>
            </div>
          </div>
          {activeJob.end_time <= liveNow && (
            <button
              disabled={busy}
              onClick={() =>
                apiPost({ action: "claim", jobId: activeJob.id }, `${activeJob.item_name} Q${activeJob.target_quality} freigeschaltet!`)
              }
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Patent anmelden
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {state.items
          .filter((i) => i.category !== "raw")
          .map((item) => {
            const unlocked = state.researchProgress.find((r) => r.item_id === item.id)?.unlocked_quality || 1;
            const nextQ = unlocked + 1;
            const cfg = RESEARCH_COSTS[nextQ];

            return (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-800 bg-[#131a24] flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-100">{item.name}</div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {[1, 2, 3, 4, 5].map((q) => (
                      <span
                        key={q}
                        className={`px-1.5 py-0.5 text-[10px] font-mono rounded ${
                          q <= unlocked ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-500"
                        }`}
                      >
                        Q{q}
                      </span>
                    ))}
                  </div>
                </div>

                {unlocked < 5 && cfg ? (
                  <button
                    disabled={busy || Boolean(activeJob)}
                    onClick={() =>
                      apiPost({ action: "start", itemId: item.id }, `Forschung für ${item.name} Q${nextQ} gestartet!`)
                    }
                    className="shrink-0 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium cursor-pointer"
                  >
                    Q{nextQ} · ${cfg.cost.toLocaleString("de-DE")}
                  </button>
                ) : (
                  <span className="text-xs font-mono text-emerald-400">MAX Q5</span>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
