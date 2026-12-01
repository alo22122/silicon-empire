"use client";

import { useState } from "react";
import type { FullGameState, MarketOrderDto } from "@/types/game";
import { NPC_WHOLESALE_MULTIPLIER } from "@/lib/catalog";
import { ArrowLeftRight, FileCheck2, Trash2, Bot, ShoppingBag } from "lucide-react";

interface Props {
  state: FullGameState;
  liveNow: number;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function MarketTab({ state, onRefresh, notify }: Props) {
  const [filterItemId, setFilterItemId] = useState<number>(0);
  const [filterQuality, setFilterQuality] = useState<number>(0);
  const [orderType, setOrderType] = useState<"sell" | "buy">("sell");
  const [formItemId, setFormItemId] = useState<number>(state.items[0]?.id || 1);
  const [formQuality, setFormQuality] = useState<number>(1);
  const [formQty, setFormQty] = useState<number>(10);
  const [formPrice, setFormPrice] = useState<number>(10);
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
      if (!res.ok) notify(data.error || "Fehler", true);
      else {
        notify(msg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const filteredOrders = state.marketOrders.filter((o) => {
    if (filterItemId > 0 && o.item_id !== filterItemId) return false;
    if (filterQuality > 0 && o.quality !== filterQuality) return false;
    return true;
  });

  const sellOrders = filteredOrders.filter((o) => o.order_type === "sell");
  const buyOrders = filteredOrders.filter((o) => o.order_type === "buy");

  function renderOrderRow(o: MarketOrderDto) {
    const isMine = o.user_id === state.user.id;
    const desiredQty = fillQtyMap[o.id] ?? Math.min(10, o.quantity_remaining);

    return (
      <div
        key={o.id}
        className="p-3.5 rounded-lg border border-slate-800 bg-[#0c1117] flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-slate-100">{o.item_name}</span>
            <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-sky-500/15 text-sky-300">
              Q{o.quality}
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              {o.trader_is_bot === 1 && <Bot className="w-3 h-3 text-amber-400" />}
              {o.trader_name}
            </span>
          </div>
          <div className="flex gap-4 mt-1 text-xs font-mono text-slate-300 tabular-nums">
            <span>Menge: {o.quantity_remaining} {o.unit_label}</span>
            <span className="text-emerald-400">${o.price_per_unit.toFixed(2)} / Stk</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isMine ? (
            <button
              disabled={busy}
              onClick={() => apiPost("/api/market", { action: "cancel_order", orderId: o.id }, "Order storniert.")}
              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Stornieren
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
                className="w-20 px-2 py-1.5 rounded bg-[#131a24] border border-slate-700 text-xs font-mono text-slate-100"
              />
              <button
                disabled={busy}
                onClick={() =>
                  apiPost(
                    "/api/market",
                    { action: "fill_order", orderId: o.id, quantity: desiredQty },
                    o.order_type === "sell"
                      ? `${desiredQty}× ${o.item_name} gekauft!`
                      : `${desiredQty}× ${o.item_name} an Kaufgesuch geliefert!`
                  )
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-medium text-white cursor-pointer ${
                  o.order_type === "sell" ? "bg-sky-600 hover:bg-sky-500" : "bg-emerald-600 hover:bg-emerald-500"
                }`}
              >
                {o.order_type === "sell"
                  ? `Kaufen ($${(desiredQty * o.price_per_unit).toFixed(0)})`
                  : `Liefern (+$${(desiredQty * o.price_per_unit).toFixed(0)})`}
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
          <h2 className="text-lg font-semibold text-slate-100">B2B-Spielerbörse (Orderbuch)</h2>
          <p className="text-xs text-slate-400">
            Handle Rohstoffe, Bauteile und Endprodukte mit anderen Firmen & KI-Konzernen. Teilkäufe jederzeit möglich.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterItemId}
            onChange={(e) => setFilterItemId(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-[#131a24] border border-slate-700 text-xs text-slate-200"
          >
            <option value={0}>Alle Items</option>
            {state.items.map((it) => (
              <option key={it.id} value={it.id}>
                {it.name}
              </option>
            ))}
          </select>
          <select
            value={filterQuality}
            onChange={(e) => setFilterQuality(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg bg-[#131a24] border border-slate-700 text-xs text-slate-200"
          >
            <option value={0}>Alle Qualitäten</option>
            {[1, 2, 3, 4, 5].map((q) => (
              <option key={q} value={q}>
                Q{q}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Form */}
        <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5 space-y-4 h-fit">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-sky-400" /> Neue Order aufgeben
          </h3>

          <div className="flex rounded-lg bg-[#0c1117] p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setOrderType("sell")}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition ${
                orderType === "sell" ? "bg-sky-600 text-white" : "text-slate-400"
              }`}
            >
              Verkaufen (Sell)
            </button>
            <button
              type="button"
              onClick={() => setOrderType("buy")}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition ${
                orderType === "buy" ? "bg-emerald-600 text-white" : "text-slate-400"
              }`}
            >
              Kaufgesuch (Buy)
            </button>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Item</label>
            <select
              value={formItemId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setFormItemId(id);
                const it = state.items.find((x) => x.id === id);
                if (it) setFormPrice(it.base_npc_price);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm text-slate-100"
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
              <label className="block text-xs text-slate-400 mb-1">Qualität</label>
              <select
                value={formQuality}
                onChange={(e) => setFormQuality(Number(e.target.value))}
                className="w-full px-2 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm font-mono text-slate-100"
              >
                {[1, 2, 3, 4, 5].map((q) => (
                  <option key={q} value={q}>
                    Q{q}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Menge</label>
              <input
                type="number"
                min={1}
                value={formQty}
                onChange={(e) => setFormQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm font-mono text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Preis ($)</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={formPrice}
                onChange={(e) => setFormPrice(Math.max(0.5, Number(e.target.value) || 1))}
                className="w-full px-2 py-2 rounded-lg bg-[#0c1117] border border-slate-700 text-sm font-mono text-slate-100"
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
                orderType === "sell" ? "Verkaufsangebot eingestellt!" : "Kaufgesuch platziert!"
              )
            }
            className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium cursor-pointer"
          >
            {orderType === "sell"
              ? `Angebot einstellen ($${(formQty * formPrice).toFixed(0)})`
              : `Kaufgesuch hinterlegen ($${(formQty * formPrice).toFixed(0)})`}
          </button>

          {/* NPC-Großhändler (Teurer Notfall-Sofortkauf) */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h4 className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" /> NPC-Großhändler (+75 % Aufschlag)
            </h4>
            <p className="text-[11px] text-slate-400">
              Unbegrenzter Sofortkauf (Q1), falls gerade kein Spieler oder Bot liefert.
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
                      `${formQty}× ${selItem.name} vom NPC-Großhändler gekauft!`
                    )
                  }
                  className="w-full py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-xs font-medium cursor-pointer"
                >
                  {formQty}× {selItem?.name} sofort kaufen (${(npcUnitPrice * formQty).toFixed(0)})
                </button>
              );
            })()}
          </div>
        </div>

        {/* Order Book */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Verkaufsangebote ({sellOrders.length})
            </h3>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {sellOrders.length === 0 ? (
                <p className="text-xs text-slate-400">Keine passenden Verkaufsangebote.</p>
              ) : (
                sellOrders.map(renderOrderRow)
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#131a24] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Kaufgesuche ({buyOrders.length})
            </h3>
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {buyOrders.length === 0 ? (
                <p className="text-xs text-slate-400">Keine passenden Kaufgesuche.</p>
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
      if (!res.ok) notify(data.error || "Fehler", true);
      else {
        notify(`Großauftrag erfüllt! +$${Number(data.reward).toLocaleString("de-DE")}`);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">NPC-Großaufträge & Ausschreibungen</h2>
        <p className="text-xs text-slate-400">
          Regierungen und Rechenzentren suchen große Mengen an Endprodukten (Item-Sink). Erfüllung bringt sofort frisches Kapital.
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
              className="p-5 rounded-xl border border-slate-800 bg-[#131a24] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-100 text-sm">{c.title}</h3>
                    <p className="text-xs text-slate-400">{c.client_name}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono text-slate-300">
                    noch {hoursLeft}h
                  </span>
                </div>

                <div className="mt-4 p-3 rounded-lg bg-[#0c1117] border border-slate-800 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Gesucht:</span>
                    <span className="text-slate-100">
                      {c.quantity_required}× {c.item_name} (min. Q{c.min_quality})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Dein Lagerbestand:</span>
                    <span className={ready ? "text-emerald-400" : "text-amber-400"}>
                      {avail} / {c.quantity_required}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Belohnung:</span>
                    <span className="text-emerald-400 font-semibold">
                      ${Math.round(c.reward_total * bonus).toLocaleString("de-DE")}
                      {bonus > 1 && " (+50% KI-Event!)"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                disabled={busy || !ready}
                onClick={() => fulfill(c.id)}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" /> Auftrag ausliefern
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
