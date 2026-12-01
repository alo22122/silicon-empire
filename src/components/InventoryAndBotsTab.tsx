"use client";

import { useState } from "react";
import type { FullGameState } from "@/types/game";
import type { ItemCategory } from "@/lib/catalog";
import { Package, GitBranch, Bot, Play, Wallet } from "lucide-react";

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  raw: "Tier 1 · Rohstoffe & Energie",
  intermediate: "Tier 2 · Veredelte Materialien",
  component: "Tier 3 · Bauteile",
  end_product: "Tier 4 · Endprodukte",
};

export function InventoryTab({ state }: { state: FullGameState }) {
  const categories: ItemCategory[] = ["raw", "intermediate", "component", "end_product"];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Lager & Wertschöpfungskette</h2>
        <p className="text-xs text-slate-400">
          Alle deine Bestände nach Qualitätsstufen (Q1–Q5) sowie die vollständigen Rezepte aller 20 Tech-Items.
        </p>
      </div>

      {/* Inventory */}
      <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2 mb-4">
          <Package className="w-4 h-4 text-sky-400" /> Aktueller Lagerbestand
        </h3>
        {state.inventory.length === 0 ? (
          <p className="text-xs text-slate-400">Dein Lager ist aktuell leer.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {state.inventory.map((inv) => (
              <div
                key={inv.id}
                className="p-3 rounded-lg bg-[#0c1117] border border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-slate-100">{inv.name}</div>
                  <span className="text-[10px] font-mono text-sky-400">Qualität Q{inv.quality}</span>
                </div>
                <div className="text-right font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {inv.quantity} <span className="text-[10px] text-slate-400">{inv.unit_label}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Production Tree / Recipes */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-emerald-400" /> Produktionsbaum & Rezepte
        </h3>
        {categories.map((cat) => {
          const catItems = state.items.filter((i) => i.category === cat);
          return (
            <div key={cat} className="rounded-xl border border-slate-800 bg-[#131a24] p-4 space-y-3">
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                {CATEGORY_LABELS[cat]}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {catItems.map((it) => {
                  const recs = state.recipes.filter((r) => r.output_item_id === it.id);
                  const outQty = recs[0]?.output_quantity ?? 20;
                  return (
                    <div key={it.id} className="p-3 rounded-lg bg-[#0c1117] border border-slate-800 text-xs">
                      <div className="flex justify-between font-medium text-slate-100 mb-1">
                        <span>
                          {outQty}× {it.name}
                        </span>
                        <span className="font-mono text-emerald-400">${it.base_npc_price}</span>
                      </div>
                      {recs.length === 0 ? (
                        <p className="text-[11px] text-slate-500">Direkte Förderung (keine Vorprodukte)</p>
                      ) : (
                        <div className="text-[11px] text-slate-400 space-y-0.5">
                          {recs.map((r) => (
                            <div key={r.id}>
                              ← {r.input_quantity}× {r.input_name}
                            </div>
                          ))}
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
  );
}

export function FinanceAndBotsTab({
  state,
  onRefresh,
  notify,
}: {
  state: FullGameState;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [botLogs, setBotLogs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function triggerBotTick() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bot_tick" }),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Fehler", true);
      else {
        setBotLogs(data.logs || []);
        notify(`Bot-Tick ausgeführt (${(data.logs || []).length} Marktaktionen).`);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Bots */}
      <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Bot className="w-4 h-4 text-amber-400" /> KI-Mitspieler (Bot-Steuerung)
          </h3>
          <button
            disabled={busy}
            onClick={triggerBotTick}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> Bot-Markt-Tick
          </button>
        </div>

        <p className="text-xs text-slate-400">
          Diese 4 spezialisierten KI-Konzerne handeln auf dem B2B-Markt, stellen Rohstoffe ein und kaufen Endprodukte auf.
        </p>

        <div className="space-y-2">
          {state.bots.map((b) => (
            <div
              key={b.id}
              className="p-3 rounded-lg bg-[#0c1117] border border-slate-800 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-medium text-slate-100">{b.company_name}</div>
                <div className="text-[11px] text-slate-400 font-mono">Fokus: {b.bot_specialty}</div>
              </div>
              <div className="font-mono text-emerald-400">${b.cash.toLocaleString("de-DE")}</div>
            </div>
          ))}
        </div>

        {botLogs.length > 0 && (
          <div className="p-3 rounded-lg bg-[#0c1117] border border-slate-800 space-y-1">
            <div className="text-[11px] font-mono text-slate-400">Letzte Bot-Aktionen:</div>
            {botLogs.map((l, idx) => (
              <div key={idx} className="text-xs text-slate-300">
                • {l}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Financial Ledger */}
      <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-400" /> Kontoauszug (Letzte Buchungen)
        </h3>
        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {state.transactions.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-lg bg-[#0c1117] border border-slate-800 flex items-center justify-between gap-2 text-xs"
            >
              <span className="text-slate-300">{t.description}</span>
              <span
                className={`font-mono font-semibold tabular-nums shrink-0 ${
                  t.amount >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {t.amount >= 0 ? "+" : ""}${t.amount.toLocaleString("de-DE", { maximumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
