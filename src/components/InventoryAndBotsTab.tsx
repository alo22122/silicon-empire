"use client";

import { useState } from "react";
import type { FullGameState } from "@/types/game";
import type { ItemCategory } from "@/lib/catalog";
import { Package, GitBranch, Bot, Wallet } from "lucide-react";

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  raw: "Tier 1 · Raw Materials & Energy",
  intermediate: "Tier 2 · Refined Materials",
  component: "Tier 3 · Components",
  end_product: "Tier 4 · End Products",
};

export function InventoryTab({ state }: { state: FullGameState }) {
  const [search, setSearch] = useState("");
  const categories: ItemCategory[] = ["raw", "intermediate", "component", "end_product"];

  const filteredInv = state.inventory.filter((inv) =>
    inv.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Warehouse & Value Chain</h2>
          <p className="text-xs text-zinc-400">
            All inventory items grouped by quality (Q1–Q5) and full crafting recipes across 4 tiers.
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items..."
          className="px-3 py-1.5 rounded-lg bg-[#141417] border border-zinc-700 text-xs text-zinc-200 w-56"
        />
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5">
        <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 mb-4">
          <Package className="w-4 h-4 text-zinc-300" /> Current Inventory
        </h3>
        {filteredInv.length === 0 ? (
          <p className="text-xs text-zinc-400">No matching items in your warehouse.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredInv.map((inv) => (
              <div
                key={inv.id}
                className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-zinc-100">{inv.name}</div>
                  <span className="text-[10px] font-mono text-zinc-300">Quality Q{inv.quality}</span>
                </div>
                <div className="text-right font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                  {inv.quantity} <span className="text-[10px] text-zinc-400">{inv.unit_label}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-emerald-400" /> Production Tree & Recipes
        </h3>
        {categories.map((cat) => {
          const catItems = state.items.filter(
            (i) => i.category === cat && i.name.toLowerCase().includes(search.toLowerCase())
          );
          if (catItems.length === 0) return null;
          return (
            <div key={cat} className="rounded-xl border border-zinc-800 bg-[#141417] p-4 space-y-3">
              <h4 className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                {CATEGORY_LABELS[cat]}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {catItems.map((it) => {
                  const recs = state.recipes.filter((r) => r.output_item_id === it.id);
                  const outQty = recs[0]?.output_quantity ?? 20;
                  return (
                    <div key={it.id} className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 text-xs">
                      <div className="flex justify-between font-medium text-zinc-100 mb-1">
                        <span>
                          {outQty}× {it.name}
                        </span>
                        <span className="font-mono text-emerald-400">${it.base_npc_price}</span>
                      </div>
                      {recs.length === 0 ? (
                        <p className="text-[11px] text-zinc-500">Direct extraction (no inputs required)</p>
                      ) : (
                        <div className="text-[11px] text-zinc-400 space-y-0.5">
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

export function FinanceAndBotsTab({ state }: { state: FullGameState }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Bot className="w-4 h-4 text-amber-400" /> Active Market Corporations
          </h3>
        </div>

        <p className="text-xs text-zinc-400">
          Specialized AI suppliers and global buyers automatically trade on the B2B Exchange every 5 minutes.
        </p>

        <div className="space-y-2">
          {state.bots.map((b) => (
            <div
              key={b.id}
              className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-medium text-zinc-100">{b.company_name}</div>
                <div className="text-[11px] text-zinc-400 font-mono">Focus: {b.bot_specialty}</div>
              </div>
              <div className="font-mono text-emerald-400">${b.cash.toLocaleString("en-US")}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-400" /> Financial Ledger
        </h3>
        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {state.transactions.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between gap-2 text-xs"
            >
              <span className="text-zinc-300">{t.description}</span>
              <span
                className={`font-mono font-semibold tabular-nums shrink-0 ${
                  t.amount >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {t.amount >= 0 ? "+" : ""}${t.amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
