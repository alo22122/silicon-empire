"use client";

import { useState } from "react";
import type { FullGameState, MarketOrderDto } from "@/types/game";
import { NPC_WHOLESALE_MULTIPLIER, QUALITY_PRICE_MULTIPLIER } from "@/lib/catalog";
import { ArrowLeftRight, FileCheck2, Trash2, Bot, ShoppingBag } from "lucide-react";

interface Props {
  state: FullGameState;
  liveNow: number;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function MarketTab({ state, onRefresh, notify }: Props) {
  const [search, setSearch] = useState<string>("");
  const [filterQuality, setFilterQuality] = useState<number>(0);
  const [orderType, setOrderType] = useState<"sell" | "buy">("sell");
  const [formItemId, setFormItemId] = useState<number>(state.items[0]?.id || 1);
  const [formQuality, setFormQuality] = useState<number>(1);
  const [formQty, setFormQty] = useState<number>(10);
  const [formPrice, setFormPrice] = useState<number>(state.items[0]?.base_npc_price || 2.5);
  const [fillQtyMap, setFillQtyMap] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);

  async function apiPost(url: string, body: Record<string, unknown>, msg: string) {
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
        notify(msg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const filteredOrders = state.marketOrders.filter((o) => {
    if (search.trim() && !o.item_name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterQuality > 0 && o.quality !== filterQuality) return false;
    return true;
  });

  const sellOrders = filteredOrders.filter((o) => o.order_type === "sell");
  const buyOrders = filteredOrders.filter((o) => o.order_type === "buy");

  function renderOrderRow(o: MarketOrderDto) {
    const isMine = o.user_id === state.user.id;
    const desiredQty = Math.min(o.quantity_remaining, fillQtyMap[o.id] ?? Math.min(10, o.quantity_remaining));

    return (
      <div
        key={o.id}
        className="p-3.5 rounded-lg border border-zinc-800 bg-[#0b0b0d] flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-zinc-100">{o.item_name}</span>
            <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 text-zinc-200">
              Q{o.quality}
            </span>
            <span className="text-xs text-zinc-400 flex items-center gap-1">
              {o.trader_is_bot === 1 && <Bot className="w-3 h-3 text-amber-400" />}
              {o.trader_name}
            </span>
          </div>
          <div className="flex gap-4 mt-1 text-xs font-mono text-zinc-300 tabular-nums">
            <span>Qty: {o.quantity_remaining} {o.unit_label}</span>
            <span className="text-emerald-400">${o.price_per_unit.toFixed(2)} / unit</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isMine ? (
            <button
              disabled={busy}
              onClick={() => apiPost("/api/market", { action: "cancel_order", orderId: o.id }, "Order cancelled.")}
              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Cancel
            </button>
          ) : (
            <>
              <input
                type="number"
                min={1}
                max={o.quantity_remaining}
                value={desiredQty}
                onChange={(e) =>
                  setFillQtyMap({ ...fillQtyMap, [o.id]: Math.max(1, Math.min(o.quantity_remaining, Number(e.target.value) || 1)) })
                }
                className="w-20 px-2 py-1.5 rounded bg-[#141417] border border-zinc-700 text-xs font-mono text-zinc-100"
              />
              <button
                disabled={busy}
                onClick={() =>
                  apiPost(
                    "/api/market",
                    { action: "fill_order", orderId: o.id, quantity: desiredQty },
                    o.order_type === "sell"
                      ? `Purchased ${desiredQty}× ${o.item_name}!`
                      : `Delivered ${desiredQty}× ${o.item_name}!`
                  )
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  o.order_type === "sell"
                    ? "bg-zinc-100 hover:bg-white text-zinc-950 font-semibold"
                    : "bg-emerald-600 hover:bg-emerald-500 text-white"
                }`}
              >
                {o.order_type === "sell"
                  ? `Buy ($${(desiredQty * o.price_per_unit).toFixed(0)})`
                  : `Sell (+$${(desiredQty * o.price_per_unit).toFixed(0)})`}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">B2B Player Exchange</h2>
          <p className="text-xs text-zinc-400">
            Trade raw materials, components, and end products with other corporations. Partial fills supported.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order book..."
            className="px-3 py-1.5 rounded-lg bg-[#141417] border border-zinc-700 text-xs text-zinc-200 w-44"
          />
          <select
            value={filterQuality}
            onChange={(e) => setFilterQuality(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-[#141417] border border-zinc-700 text-xs text-zinc-200"
          >
            <option value={0}>All Qualities</option>
            {[1, 2, 3, 4, 5].map((q) => (
              <option key={q} value={q}>
                Q{q}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-zinc-300" /> Place Order
          </h3>

          <div className="flex rounded-lg bg-[#0b0b0d] p-1 border border-zinc-800">
            <button
              type="button"
              onClick={() => setOrderType("sell")}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                orderType === "sell" ? "bg-zinc-100 text-zinc-950 font-semibold" : "text-zinc-400"
              }`}
            >
              Sell Order
            </button>
            <button
              type="button"
              onClick={() => setOrderType("buy")}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                orderType === "buy" ? "bg-emerald-600 text-white" : "text-zinc-400"
              }`}
            >
              Buy Order
            </button>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Item</label>
            <select
              value={formItemId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setFormItemId(id);
                const it = state.items.find((x) => x.id === id);
                if (it) setFormPrice(Number((it.base_npc_price * (QUALITY_PRICE_MULTIPLIER[formQuality] || 1)).toFixed(2)));
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm text-zinc-100"
            >
              {state.items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} (Ref: ${it.base_npc_price})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Quality</label>
              <select
                value={formQuality}
                onChange={(e) => {
                  const q = Number(e.target.value);
                  setFormQuality(q);
                  const it = state.items.find((x) => x.id === formItemId);
                  if (it) setFormPrice(Number((it.base_npc_price * (QUALITY_PRICE_MULTIPLIER[q] || 1)).toFixed(2)));
                }}
                className="w-full px-2 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm font-mono text-zinc-100"
              >
                {[1, 2, 3, 4, 5].map((q) => (
                  <option key={q} value={q}>
                    Q{q}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={formQty}
                onChange={(e) => setFormQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm font-mono text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Price ($)</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={formPrice}
                onChange={(e) => setFormPrice(Math.max(0.5, Number(e.target.value) || 1))}
                className="w-full px-2 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-sm font-mono text-zinc-100"
              />
            </div>
          </div>

          <button
            disabled={busy}
            onClick={() =>
              apiPost(
                "/api/market",
                {
                  action: "place_order",
                  orderType,
                  itemId: formItemId,
                  quality: formQuality,
                  quantity: formQty,
                  pricePerUnit: formPrice,
                },
                orderType === "sell" ? "Sell order listed!" : "Buy order placed!"
              )
            }
            className="w-full py-2.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            {orderType === "sell"
              ? `List Sell Order ($${(formQty * formPrice).toFixed(0)})`
              : `Place Buy Order ($${(formQty * formPrice).toFixed(0)})`}
          </button>

          {/* NPC Wholesale */}
          <div className="pt-4 border-t border-zinc-800 space-y-3">
            <h4 className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" /> NPC Wholesale (+75% Markup)
            </h4>
            <p className="text-[11px] text-zinc-400">
              Unlimited instant Q1 supply whenever no player or bot is selling.
            </p>
            {(() => {
              const selItem = state.items.find((x) => x.id === formItemId) || state.items[0];
              const npcUnitPrice = selItem ? Number((selItem.base_npc_price * NPC_WHOLESALE_MULTIPLIER).toFixed(2)) : 0;
              return (
                <button
                  disabled={busy || !selItem}
                  onClick={() =>
                    apiPost(
                      "/api/market",
                      { action: "buy_npc", itemId: selItem.id, quantity: formQty },
                      `Purchased ${formQty}× ${selItem.name} from NPC Wholesale!`
                    )
                  }
                  className="w-full py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-xs font-medium cursor-pointer"
                >
                  Buy {formQty}× {selItem?.name} Now (${(npcUnitPrice * formQty).toFixed(0)})
                </button>
              );
            })()}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-100">
              Sell Orders ({sellOrders.length})
            </h3>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {sellOrders.length === 0 ? (
                <p className="text-xs text-zinc-400">No matching sell orders.</p>
              ) : (
                sellOrders.map(renderOrderRow)
              )}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-100">
              Buy Orders ({buyOrders.length})
            </h3>
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {buyOrders.length === 0 ? (
                <p className="text-xs text-zinc-400">No matching buy orders.</p>
              ) : (
                buyOrders.map(renderOrderRow)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContractsTab({ state, liveNow, onRefresh, notify }: Props) {
  const [busy, setBusy] = useState(false);

  async function fulfill(contractId: number) {
    setBusy(true);
    try {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId }),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Error", true);
      else {
        notify(`Contract delivered! +$${Number(data.reward).toLocaleString("en-US")}`);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">NPC Bulk Contracts</h2>
        <p className="text-xs text-zinc-400">
          Governments and datacenters request high-volume end products. Delivering contracts removes goods from the market and injects cash.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.npcContracts.map((c) => {
          const avail = state.inventory
            .filter((i) => i.item_id === c.item_id && i.quality >= c.min_quality)
            .reduce((s, i) => s + i.quantity, 0);
          const ready = avail >= c.quantity_required;
          const hoursLeft = Math.max(0, Math.round((c.expires_at - liveNow) / 3600));
          const bonus =
            c.item_slug === "ai_server" && state.gameState.activeEvent.effects.aiServerDemandBonus
              ? state.gameState.activeEvent.effects.aiServerDemandBonus
              : 1.0;

          return (
            <div
              key={c.id}
              className="p-5 rounded-xl border border-zinc-800 bg-[#141417] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-zinc-100 text-sm">{c.title}</h3>
                    <p className="text-xs text-zinc-400">{c.client_name}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-[11px] font-mono text-zinc-300">
                    {hoursLeft}h left
                  </span>
                </div>

                <div className="mt-4 p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Required:</span>
                    <span className="text-zinc-100">
                      {c.quantity_required}× {c.item_name} (min. Q{c.min_quality})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">In Warehouse:</span>
                    <span className={ready ? "text-emerald-400" : "text-amber-400"}>
                      {avail} / {c.quantity_required}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Payout:</span>
                    <span className="text-emerald-400 font-semibold">
                      ${Math.round(c.reward_total * bonus).toLocaleString("en-US")}
                      {bonus > 1 && " (+50% AI Boom!)"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                disabled={busy || !ready}
                onClick={() => fulfill(c.id)}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" /> Deliver Contract
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
