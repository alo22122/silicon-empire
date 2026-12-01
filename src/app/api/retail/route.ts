import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { addInventory, addTransaction, getGameNow, recalculateRetailStores } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const gameNow = getGameNow(db);

    recalculateRetailStores(db, userId);

    if (action === "stock") {
      const buildingId = Number(body.buildingId);
      const itemId = Number(body.itemId);
      const quality = Math.max(1, Math.min(5, Number(body.quality || 1)));
      const quantity = Math.max(1, Number(body.quantity || 1));
      const sellPrice = Math.max(1, Number(body.sellPrice || 100));

      const building = db
        .prepare("SELECT id, building_type FROM buildings WHERE id = ? AND user_id = ?")
        .get(buildingId, userId) as { id: number; building_type: string } | undefined;
      if (!building || (building.building_type !== "tech_store" && building.building_type !== "supermarket")) {
        return NextResponse.json({ error: "Not a valid retail store." }, { status: 400 });
      }

      const item = db.prepare("SELECT id, slug, category, name FROM items WHERE id = ?").get(itemId) as
        | { id: number; slug: string; category: string; name: string }
        | undefined;
      if (!item || item.category !== "end_product") {
        return NextResponse.json({ error: "Only end products can be sold in retail stores." }, { status: 400 });
      }

      const foodSlugs = new Set(["orange_juice", "pasteurized_milk", "artisan_bread", "gourmet_chocolate", "organic_meal_kit"]);
      const isFood = foodSlugs.has(item.slug);
      if (building.building_type === "supermarket" && !isFood) {
        return NextResponse.json({ error: "Supermarkets only sell food & beverages!" }, { status: 400 });
      }
      if (building.building_type === "tech_store" && isFood) {
        return NextResponse.json({ error: "Electronics Megastores only sell tech products!" }, { status: 400 });
      }

      const tx = db.transaction(() => {
        addInventory(db, userId, itemId, quality, -quantity);

        const existing = db
          .prepare("SELECT id FROM retail_stock WHERE building_id = ? AND item_id = ? AND quality = ?")
          .get(buildingId, itemId, quality) as { id: number } | undefined;

        if (existing) {
          db.prepare(
            "UPDATE retail_stock SET quantity = quantity + ?, sell_price = ?, last_calculated_at = ? WHERE id = ?"
          ).run(quantity, sellPrice, gameNow, existing.id);
        } else {
          db.prepare(
            "INSERT INTO retail_stock (building_id, user_id, item_id, quality, quantity, sell_price, last_calculated_at, pending_revenue, sold_total) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)"
          ).run(buildingId, userId, itemId, quality, quantity, sellPrice, gameNow);
        }
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "update_price") {
      const stockId = Number(body.stockId);
      const sellPrice = Math.max(1, Number(body.sellPrice || 1));
      const row = db.prepare("SELECT id FROM retail_stock WHERE id = ? AND user_id = ?").get(stockId, userId);
      if (!row) return NextResponse.json({ error: "Bestand nicht gefunden." }, { status: 404 });

      db.prepare("UPDATE retail_stock SET sell_price = ?, last_calculated_at = ? WHERE id = ?").run(
        sellPrice,
        gameNow,
        stockId
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "collect") {
      const stockId = Number(body.stockId);
      const row = db
        .prepare(
          `SELECT rs.id, rs.pending_revenue, i.name as item_name
           FROM retail_stock rs JOIN items i ON rs.item_id = i.id
           WHERE rs.id = ? AND rs.user_id = ?`
        )
        .get(stockId, userId) as { id: number; pending_revenue: number; item_name: string } | undefined;

      if (!row) return NextResponse.json({ error: "Bestand nicht gefunden." }, { status: 404 });
      if (row.pending_revenue <= 0) {
        return NextResponse.json({ error: "Noch keine Einnahmen zum Abholen vorhanden." }, { status: 400 });
      }

      const rev = Math.round(row.pending_revenue * 100) / 100;
      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(rev, userId);
        db.prepare("UPDATE retail_stock SET pending_revenue = 0 WHERE id = ?").run(row.id);
        addTransaction(db, userId, "retail_sale", rev, `Tech-Store Umsatz: ${row.item_name}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true, collected: rev });
    }

    return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
