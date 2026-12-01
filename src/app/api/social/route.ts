import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { getGameNow } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const now = getGameNow(db);

    if (action === "send_chat") {
      const message = String(body.message || "").trim();
      const channel = String(body.channel || "global");
      if (message.length < 1 || message.length > 280) {
        return NextResponse.json({ error: "Message must be 1–280 characters." }, { status: 400 });
      }
      db.prepare("INSERT INTO chat_messages (user_id, channel, message, created_at) VALUES (?, ?, ?, ?)").run(
        userId,
        channel,
        message,
        now
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "create_syndicate") {
      const name = String(body.name || "").trim();
      const tag = String(body.tag || "").trim().toUpperCase().slice(0, 5);
      const description = String(body.description || "").trim().slice(0, 140);
      if (name.length < 3 || tag.length < 2) {
        return NextResponse.json({ error: "Syndicate name (min 3) and tag (2–5 chars) required." }, { status: 400 });
      }
      const already = db.prepare("SELECT syndicate_id FROM syndicate_members WHERE user_id = ?").get(userId);
      if (already) return NextResponse.json({ error: "Leave your current syndicate first." }, { status: 400 });

      const tx = db.transaction(() => {
        const res = db
          .prepare("INSERT INTO syndicates (name, tag, founder_id, description, created_at) VALUES (?, ?, ?, ?, ?)")
          .run(name, tag, userId, description, now);
        const synId = Number(res.lastInsertRowid);
        db.prepare("INSERT INTO syndicate_members (user_id, syndicate_id, role, joined_at) VALUES (?, ?, 'founder', ?)").run(
          userId,
          synId,
          now
        );
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "join_syndicate") {
      const syndicateId = Number(body.syndicateId);
      const already = db.prepare("SELECT syndicate_id FROM syndicate_members WHERE user_id = ?").get(userId);
      if (already) return NextResponse.json({ error: "Leave your current syndicate first." }, { status: 400 });
      const syn = db.prepare("SELECT id FROM syndicates WHERE id = ?").get(syndicateId);
      if (!syn) return NextResponse.json({ error: "Syndicate not found." }, { status: 404 });

      db.prepare("INSERT INTO syndicate_members (user_id, syndicate_id, role, joined_at) VALUES (?, ?, 'member', ?)").run(
        userId,
        syndicateId,
        now
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "leave_syndicate") {
      db.prepare("DELETE FROM syndicate_members WHERE user_id = ?").run(userId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
