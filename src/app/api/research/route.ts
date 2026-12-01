import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { RESEARCH_COSTS } from "@/lib/catalog";
import { addTransaction, getGameState } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const { gameNow, speedMode } = getGameState(db);

    if (action === "start") {
      const itemId = Number(body.itemId);
      const item = db.prepare("SELECT id, name FROM items WHERE id = ?").get(itemId) as
        | { id: number; name: string }
        | undefined;
      if (!item) return NextResponse.json({ error: "Item nicht gefunden." }, { status: 404 });

      const activeJob = db.prepare("SELECT id FROM research_jobs WHERE user_id = ?").get(userId);
      if (activeJob) return NextResponse.json({ error: "Es läuft bereits eine Forschung." }, { status: 400 });

      const prog = db
        .prepare("SELECT unlocked_quality FROM research_progress WHERE user_id = ? AND item_id = ?")
        .get(userId, itemId) as { unlocked_quality: number } | undefined;
      const currentQ = prog ? prog.unlocked_quality : 1;
      const targetQ = currentQ + 1;

      if (targetQ > 5) return NextResponse.json({ error: "Maximale Qualität (Q5) bereits erreicht." }, { status: 400 });

      const cfg = RESEARCH_COSTS[targetQ];
      const user = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number };
      if (user.cash < cfg.cost) {
        return NextResponse.json({ error: `Nicht genug Kapital ($${cfg.cost.toLocaleString()} benötigt).` }, { status: 400 });
      }

      const dur = speedMode === "fast" ? cfg.durationSecFast : cfg.durationSecRealtime;

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(cfg.cost, userId);
        db.prepare(
          "INSERT INTO research_jobs (user_id, item_id, target_quality, start_time, end_time) VALUES (?, ?, ?, ?, ?)"
        ).run(userId, itemId, targetQ, gameNow, gameNow + dur);
        addTransaction(db, userId, "research", -cfg.cost, `Forschung gestartet: ${item.name} Q${targetQ}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "claim") {
      const jobId = Number(body.jobId);
      const job = db
        .prepare("SELECT * FROM research_jobs WHERE id = ? AND user_id = ?")
        .get(jobId, userId) as { id: number; item_id: number; target_quality: number; end_time: number } | undefined;

      if (!job) return NextResponse.json({ error: "Forschungsauftrag nicht gefunden." }, { status: 404 });
      if (gameNow < job.end_time) return NextResponse.json({ error: "Forschung noch nicht abgeschlossen." }, { status: 400 });

      const tx = db.transaction(() => {
        db.prepare("DELETE FROM research_jobs WHERE id = ?").run(job.id);
        const existing = db
          .prepare("SELECT id FROM research_progress WHERE user_id = ? AND item_id = ?")
          .get(userId, job.item_id) as { id: number } | undefined;
        if (existing) {
          db.prepare("UPDATE research_progress SET unlocked_quality = ? WHERE id = ?").run(
            job.target_quality,
            existing.id
          );
        } else {
          db.prepare("INSERT INTO research_progress (user_id, item_id, unlocked_quality) VALUES (?, ?, ?)").run(
            userId,
            job.item_id,
            job.target_quality
          );
        }
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
