import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { addInventory, addTransaction, getGameNow } from "@/lib/game-engine";
import { NPC_WHOLESALE_MULTIPLIER } from "@/lib/catalog";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const gameNow = getGameNow(db);

    if (action === "place_order") {
      const orderType = body.orderType === "buy" ? "buy" : "sell";
      const itemId = Number(body.itemId);
      const quality = Math.max(1, Math.min(5, Number(body.quality || 1)));
      const quantity = Math.max(1, Math.floor(Number(body.quantity || 1)));
      const pricePerUnit = Math.max(0.1, Number(body.pricePerUnit || 1));

      const item = db.prepare("SELECT id, name FROM items WHERE id = ?").get(itemId) as
        | { id: number; name: string }
        | undefined;
      if (!item) return NextResponse.json({ error: "Item nicht gefunden." }, { status: 404 });

      const user = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number };

      const tx = db.transaction(() => {
        if (orderType === "sell") {
          addInventory(db, userId, itemId, quality, -quantity);
          db.prepare(
            "INSERT INTO market_orders (user_id, order_type, item_id, quality, quantity_remaining, price_per_unit, escrow_cash, created_at) VALUES (?, 'sell', ?, ?, ?, ?, 0, ?)"
          ).run(userId, itemId, quality, quantity, pricePerUnit, gameNow);
        } else {
          const totalEscrow = quantity * pricePerUnit;
          if (user.cash < totalEscrow) {
            throw new Error(`Nicht genug Kapital für Kaufgesuch ($${totalEscrow.toLocaleString()} benötigt).`);
          }
          db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(totalEscrow, userId);
          db.prepare(
            "INSERT INTO market_orders (user_id, order_type, item_id, quality, quantity_remaining, price_per_unit, escrow_cash, created_at) VALUES (?, 'buy', ?, ?, ?, ?, ?, ?)"
          ).run(userId, itemId, quality, quantity, pricePerUnit, totalEscrow, gameNow);
          addTransaction(db, userId, "market_escrow", -totalEscrow, `Kaufgesuch hinterlegt: ${quantity}x ${item.name}`, gameNow);
        }
      });

      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "fill_order") {
      const orderId = Number(body.orderId);
      const fillQty = Math.max(1, Math.floor(Number(body.quantity || 1)));

      const order = db
        .prepare(
          `SELECT mo.*, i.name as item_name, u.company_name as owner_name
           FROM market_orders mo
           JOIN items i ON mo.item_id = i.id
           JOIN users u ON mo.user_id = u.id
           WHERE mo.id = ?`
        )
        .get(orderId) as
        | {
            id: number;
            user_id: number;
            order_type: "sell" | "buy";
            item_id: number;
            quality: number;
            quantity_remaining: number;
            price_per_unit: number;
            escrow_cash: number;
            item_name: string;
            owner_name: string;
          }
        | undefined;

      if (!order) return NextResponse.json({ error: "Order nicht mehr verfügbar." }, { status: 404 });
      if (order.user_id === userId) return NextResponse.json({ error: "Eigene Order kann nicht bedient werden." }, { status: 400 });

      const actualQty = Math.min(fillQty, order.quantity_remaining);
      const totalPrice = actualQty * order.price_per_unit;
      const buyerUser = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number };

      const tx = db.transaction(() => {
        if (order.order_type === "sell") {
          // Current user is BUYING from seller
          if (buyerUser.cash < totalPrice) {
            throw new Error(`Nicht genug Kapital ($${totalPrice.toLocaleString()} benötigt).`);
          }
          db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(totalPrice, userId);
          db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(totalPrice, order.user_id);
          addInventory(db, userId, order.item_id, order.quality, actualQty);

          addTransaction(db, userId, "market_buy", -totalPrice, `Börsenkauf: ${actualQty}x ${order.item_name} (Q${order.quality})`, gameNow);
          addTransaction(db, order.user_id, "market_sell", totalPrice, `Börsenverkauf: ${actualQty}x ${order.item_name} (Q${order.quality})`, gameNow);
        } else {
          // Current user is SELLING into a Buy Order (escrow_cash pays the current user)
          addInventory(db, userId, order.item_id, order.quality, -actualQty);
          addInventory(db, order.user_id, order.item_id, order.quality, actualQty);
          db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(totalPrice, userId);

          addTransaction(db, userId, "market_sell", totalPrice, `Kaufgesuch bedient: ${actualQty}x ${order.item_name} (Q${order.quality})`, gameNow);
        }

        const rem = order.quantity_remaining - actualQty;
        if (rem <= 0) {
          db.prepare("DELETE FROM market_orders WHERE id = ?").run(order.id);
        } else {
          const newEscrow = order.order_type === "buy" ? Math.max(0, order.escrow_cash - totalPrice) : 0;
          db.prepare("UPDATE market_orders SET quantity_remaining = ?, escrow_cash = ? WHERE id = ?").run(
            rem,
            newEscrow,
            order.id
          );
        }
      });

      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "cancel_order") {
      const orderId = Number(body.orderId);
      const order = db
        .prepare("SELECT * FROM market_orders WHERE id = ? AND user_id = ?")
        .get(orderId, userId) as
        | {
            id: number;
            order_type: "sell" | "buy";
            item_id: number;
            quality: number;
            quantity_remaining: number;
            escrow_cash: number;
          }
        | undefined;
      if (!order) return NextResponse.json({ error: "Order nicht gefunden." }, { status: 404 });

      const tx = db.transaction(() => {
        if (order.order_type === "sell") {
          addInventory(db, userId, order.item_id, order.quality, order.quantity_remaining);
        } else if (order.escrow_cash > 0) {
          db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(order.escrow_cash, userId);
          addTransaction(db, userId, "market_refund", order.escrow_cash, "Kaufgesuch storniert (Rückerstattung)", gameNow);
        }
        db.prepare("DELETE FROM market_orders WHERE id = ?").run(order.id);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "buy_npc") {
      const itemId = Number(body.itemId);
      const quantity = Math.max(1, Math.floor(Number(body.quantity || 1)));
      const item = db.prepare("SELECT id, name, base_npc_price FROM items WHERE id = ?").get(itemId) as
        | { id: number; name: string; base_npc_price: number }
        | undefined;
      if (!item) return NextResponse.json({ error: "Item nicht gefunden." }, { status: 404 });

      const unitPrice = Number((item.base_npc_price * NPC_WHOLESALE_MULTIPLIER).toFixed(2));
      const totalCost = unitPrice * quantity;
      const user = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number };
      if (user.cash < totalCost) {
        return NextResponse.json({ error: `Nicht genug Kapital ($${totalCost.toLocaleString("de-DE")} benötigt).` }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(totalCost, userId);
        addInventory(db, userId, item.id, 1, quantity);
        addTransaction(db, userId, "npc_buy", -totalCost, `NPC-Großhändler: ${quantity}× ${item.name} (Q1) à $${unitPrice}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true, totalCost });
    }

    return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
