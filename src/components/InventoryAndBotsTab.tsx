"use client";

import { useState } from "react";
import type { FullGameState } from "@/types/game";
import { EXECUTIVES, LOAN_PACKAGES, type ItemCategory } from "@/lib/catalog";
import { Package, GitBranch, Bot, Wallet, Landmark, UserCheck, TrendingUp, RefreshCw } from "lucide-react";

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

export function FinanceAndBotsTab({
  state,
  onRefresh,
  notify,
}: {
  state: FullGameState;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function capPost(body: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/capitalism", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Action failed.", true);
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
      {/* Row 1: Bank Loans & Executive Staff */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-emerald-400" /> Corporate Bank Loans & Bonds
            </h3>
            <span className="text-[11px] font-mono text-zinc-400">Active: {state.loans?.length || 0}/3</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {LOAN_PACKAGES.map((pkg) => (
              <div key={pkg.id} className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-2">
                <div className="text-xs font-semibold text-zinc-100">{pkg.label}</div>
                <div className="text-sm font-mono text-emerald-400">+${pkg.amount.toLocaleString("en-US")}</div>
                <div className="text-[10px] font-mono text-zinc-400">{(pkg.ratePerTick * 100).toFixed(2)}% / tick</div>
                <button
                  disabled={busy || (state.loans?.length || 0) >= 3}
                  onClick={() => capPost({ action: "take_loan", packageId: pkg.id }, `Issued ${pkg.label}!`)}
                  className="w-full py-1.5 rounded bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-[11px] cursor-pointer"
                >
                  Borrow
                </button>
              </div>
            ))}
          </div>
          {state.loans && state.loans.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-zinc-800">
              {state.loans.map((ln) => (
                <div key={ln.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 text-xs">
                  <div>
                    <span className="font-mono text-rose-400">${ln.principal.toLocaleString("en-US")}</span>{" "}
                    <span className="text-zinc-400">({(ln.interest_rate * 100).toFixed(2)}%/tick)</span>
                  </div>
                  <button
                    disabled={busy || state.user.cash < ln.principal}
                    onClick={() => capPost({ action: "repay_loan", loanId: ln.id }, "Loan repaid!")}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-[11px] font-medium cursor-pointer"
                  >
                    Repay
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-amber-400" /> Executive Staff (C-Suite)
          </h3>
          <div className="space-y-2.5">
            {EXECUTIVES.map((ex) => {
              const hired = state.executives?.some((e) => e.role === ex.role);
              return (
                <div key={ex.role} className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">
                      {ex.title} — <span className="text-zinc-300">{ex.name}</span>
                    </div>
                    <div className="text-[11px] text-emerald-400">{ex.bonusLabel}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{ex.description}</div>
                  </div>
                  {hired ? (
                    <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px] shrink-0">
                      HIRED
                    </span>
                  ) : (
                    <button
                      disabled={busy || state.user.cash < ex.hireCost}
                      onClick={() => capPost({ action: "hire_executive", role: ex.role }, `Hired ${ex.name}!`)}
                      className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-[11px] shrink-0 cursor-pointer"
                    >
                      Hire · ${ex.hireCost.toLocaleString("en-US")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Global Stock Market & Supply Chain Auto-Routes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> Global Stock Market & Dividends
            </h3>
            <span className="text-[11px] font-mono text-zinc-400">Dividends pay every 60s Tick</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(state.stocks || []).map((st) => (
              <div key={st.ticker} className="p-3.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-zinc-100">{st.ticker}</span>{" "}
                    <span className="text-xs text-zinc-400">{st.name}</span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-emerald-400">${st.currentPrice}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <span>Div: +${st.dividendPerTick}/share/tick</span>
                  <span>Owned: {st.sharesOwned}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={busy || state.user.cash < st.currentPrice * 5}
                    onClick={() => capPost({ action: "buy_stock", ticker: st.ticker, shares: 5 }, `Bought 5× ${st.ticker}!`)}
                    className="flex-1 py-1.5 rounded bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-semibold text-[11px] cursor-pointer"
                  >
                    Buy 5
                  </button>
                  <button
                    disabled={busy || st.sharesOwned < 5}
                    onClick={() => capPost({ action: "sell_stock", ticker: st.ticker, shares: 5 }, `Sold 5× ${st.ticker}!`)}
                    className="flex-1 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-100 font-medium text-[11px] cursor-pointer"
                  >
                    Sell 5
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-emerald-400" /> Supply Chain Auto-Routes
          </h3>
          <div className="p-4 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-100">Auto-Restock Retail Stores</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${state.autoRestockEnabled ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-800 text-zinc-400"}`}>
                {state.autoRestockEnabled ? "ACTIVE" : "OFF"}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              On every 60s Tick, automatically transfers finished consumer goods from your Warehouse onto matching Supermarket & Electronics Megastore shelves.
            </p>
            <button
              disabled={busy}
              onClick={() =>
                capPost(
                  { action: "toggle_route", routeType: "auto_restock" },
                  state.autoRestockEnabled ? "Auto-Restock paused." : "Auto-Restock Route activated!"
                )
              }
              className={`w-full py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                state.autoRestockEnabled
                  ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white"
              }`}
            >
              {state.autoRestockEnabled ? "Disable Auto-Restock" : "Enable Auto-Restock"}
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: AI Corporations & Financial Ledger */}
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
    </div>
  );
}
