import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { addInventory, addTransaction, getGameNow } from "@/lib/game-engine";
import { SPECIALIZATIONS, type SpecializationId } from "@/lib/catalog";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const companyName = String(body.company_name || "").trim();
    const specId = (body.specialization as SpecializationId) || "tech";
    const spec = SPECIALIZATIONS[specId] || SPECIALIZATIONS.tech;

    if (username.length < 3 || password.length < 4 || companyName.length < 2) {
      return NextResponse.json(
        { error: "Username (min 3), password (min 4), and company name (min 2) required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
    if (existing) {
      return NextResponse.json({ error: "Username already taken." }, { status: 409 });
    }

    const now = getGameNow(db);
    const pwHash = hashPassword(password);

    const tx = db.transaction(() => {
      // Players start with 0 buildings (all 6 plots empty) and a chosen specialization!
      const res = db
        .prepare(
          "INSERT INTO users (username, password_hash, company_name, cash, max_slots, is_bot, bot_specialty, created_at) VALUES (?, ?, ?, ?, 6, 0, ?, ?)"
        )
        .run(username, pwHash, companyName, spec.startingCash, spec.id, now);
      const userId = Number(res.lastInsertRowid);

      for (const s of spec.starterMaterials) {
        const row = db.prepare("SELECT id FROM items WHERE slug = ?").get(s.slug) as { id: number } | undefined;
        if (row) addInventory(db, userId, row.id, 1, s.qty);
      }

      // Unlock technologies granted by the chosen specialization
      for (const slug of spec.unlockedSlugs) {
        const row = db.prepare("SELECT id FROM items WHERE slug = ?").get(slug) as { id: number } | undefined;
        if (row) {
          db.prepare("INSERT OR IGNORE INTO research_progress (user_id, item_id, unlocked_quality) VALUES (?, ?, 1)").run(
            userId,
            row.id
          );
        }
      }

      addTransaction(db, userId, "seed", spec.startingCash, `Starting Capital (${spec.name}) — ${companyName}`, now);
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
