import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { DAILY_EVENTS } from "@/lib/catalog";
import { addInventory, addTransaction, getGameNow, recalculatePowerPlants, recalculateRetailStores } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const db = getDb();
    const user = db.prepare("SELECT id, username FROM users WHERE id = ?").get(userId) as
      | { id: number; username: string }
      | undefined;

    if (!user || user.username !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const action = body.action as string;
    const gameNow = getGameNow(db);

    if (action === "add_cash") {
      const amount = Number(body.amount) || 100000;
      db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(amount, userId);
      addTransaction(db, userId, "admin_grant", amount, `Admin Cash Grant (+$${amount.toLocaleString("en-US")})`, gameNow);
      return NextResponse.json({ ok: true });
    }

    if (action === "grant_all_items") {
      const qty = Math.max(1, Math.min(10000, Number(body.qty) || 100));
      const items = db.prepare("SELECT id FROM items").all() as Array<{ id: number }>;
      const tx = db.transaction(() => {
        for (const it of items) {
          addInventory(db, userId, it.id, 1, qty);
        }
      });
      tx();
      return NextResponse.json({ ok: true, count: items.length });
    }

    if (action === "unlock_all_tech") {
      const items = db.prepare("SELECT id FROM items").all() as Array<{ id: number }>;
      const tx = db.transaction(() => {
        for (const it of items) {
          db.prepare("INSERT OR REPLACE INTO research_progress (user_id, item_id, unlocked_quality) VALUES (?, ?, 5)").run(
            userId,
            it.id
          );
        }
      });
      tx();
      return NextResponse.json({ ok: true, count: items.length });
    }

    if (action === "finish_jobs") {
      db.prepare("UPDATE production_jobs SET end_time = ? WHERE user_id = ? AND end_time > ?").run(
        gameNow - 1,
        userId,
        gameNow - 1
      );
      db.prepare("UPDATE research_jobs SET end_time = ? WHERE user_id = ? AND end_time > ?").run(
        gameNow - 1,
        userId,
        gameNow - 1
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "advance_time") {
      const seconds = Math.max(60, Math.min(86400 * 7, Number(body.seconds) || 3600));
      const row = db.prepare("SELECT value FROM game_state WHERE key = 'time_offset_sec'").get() as
        | { value: string }
        | undefined;
      const cur = parseInt(row?.value || "0", 10) || 0;
      db.prepare("INSERT OR REPLACE INTO game_state (key, value) VALUES ('time_offset_sec', ?)").run(
        String(cur + seconds)
      );
      recalculatePowerPlants(db, userId);
      recalculateRetailStores(db, userId);
      return NextResponse.json({ ok: true });
    }

    if (action === "trigger_event") {
      const slug = String(body.slug || "");
      const ev = DAILY_EVENTS.find((e) => e.slug === slug);
      if (!ev) return NextResponse.json({ error: "Invalid event slug." }, { status: 400 });
      db.prepare("INSERT OR REPLACE INTO game_state (key, value) VALUES ('active_event_slug', ?)").run(ev.slug);
      db.prepare("INSERT OR REPLACE INTO game_state (key, value) VALUES ('event_started_at', ?)").run(String(gameNow));
      return NextResponse.json({ ok: true });
    }

    if (action === "reset_milestones") {
      db.prepare("DELETE FROM user_milestones WHERE user_id = ?").run(userId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
