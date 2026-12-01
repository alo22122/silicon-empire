import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { addTransaction, getGameNow } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const companyName = String(body.company_name || "").trim();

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
      // Everyone starts as a Store Owner and unlocks Specialization after getting a store running!
      const res = db
        .prepare(
          "INSERT INTO users (username, password_hash, company_name, cash, max_slots, is_bot, bot_specialty, created_at) VALUES (?, ?, ?, 90000, 6, 0, 'store_owner', ?)"
        )
        .run(username, pwHash, companyName, now);
      const userId = Number(res.lastInsertRowid);
      addTransaction(db, userId, "seed", 90000, `Founding Capital — ${companyName}`, now);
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
