import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { addInventory, addTransaction, getGameNow } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const companyName = String(body.company_name || "").trim();

    if (username.length < 3 || password.length < 4 || companyName.length < 2) {
      return NextResponse.json(
        { error: "Benutzername (min. 3), Passwort (min. 4) und Firmenname (min. 2) erforderlich." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
    if (existing) {
      return NextResponse.json({ error: "Benutzername existiert bereits." }, { status: 409 });
    }

    const now = getGameNow(db);
    const pwHash = hashPassword(password);

    const tx = db.transaction(() => {
      const res = db
        .prepare(
          "INSERT INTO users (username, password_hash, company_name, cash, max_slots, is_bot, created_at) VALUES (?, ?, ?, 75000, 6, 0, ?)"
        )
        .run(username, pwHash, companyName, now);
      const userId = Number(res.lastInsertRowid);

      db.prepare(
        "INSERT INTO buildings (user_id, building_type, name, level, slot_index, upgrades_json) VALUES (?, 'power_plant', 'Kraftwerk #1', 1, 0, '{}')"
      ).run(userId);
      db.prepare(
        "INSERT INTO buildings (user_id, building_type, name, level, slot_index, upgrades_json) VALUES (?, 'mine', 'Rohstoff-Mine #1', 1, 1, '{}')"
      ).run(userId);

      const starterItems = [
        { slug: "power", qty: 150 },
        { slug: "copper_ore", qty: 25 },
        { slug: "quartz_sand", qty: 25 },
      ];
      for (const s of starterItems) {
        const row = db.prepare("SELECT id FROM items WHERE slug = ?").get(s.slug) as { id: number } | undefined;
        if (row) addInventory(db, userId, row.id, 1, s.qty);
      }

      addTransaction(db, userId, "seed", 75000, `Gründungskapital von ${companyName}`, now);
      return userId;
    });

    const userId = tx();
    const token = signSessionToken(userId);
    const res = NextResponse.json({ ok: true, userId });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
