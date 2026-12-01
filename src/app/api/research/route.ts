import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { RESEARCH_COSTS, TECH_TREE_META } from "@/lib/catalog";
import { addTransaction, getGameState } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const { gameNow } = getGameState(db);

    if (action === "unlock_tech") {
      const itemId = Number(body.itemId);
      const item = db.prepare("SELECT id, slug, name, category FROM items WHERE id = ?").get(itemId) as
        | { id: number; slug: string; name: string; category: string }
        | undefined;
      if (!item || item.category === "raw") {
        return NextResponse.json({ error: "Item is already unlocked or invalid." }, { status: 400 });
      }

      const activeJob = db.prepare("SELECT id FROM research_jobs WHERE user_id = ?").get(userId);
      if (activeJob) return NextResponse.json({ error: "A research project is already active." }, { status: 400 });

      const existing = db
        .prepare("SELECT unlocked_quality FROM research_progress WHERE user_id = ? AND item_id = ?")
        .get(userId, itemId) as { unlocked_quality: number } | undefined;
      if (existing && existing.unlocked_quality >= 1) {
        return NextResponse.json({ error: "Technology already unlocked." }, { status: 400 });
      }

      const meta = TECH_TREE_META[item.slug];
      if (!meta) return NextResponse.json({ error: "Missing tech tree metadata." }, { status: 400 });

      if (meta.reqSlug) {
        const reqItem = db.prepare("SELECT id, name, category FROM items WHERE slug = ?").get(meta.reqSlug) as
          | { id: number; name: string; category: string }
          | undefined;
        if (reqItem && reqItem.category !== "raw") {
          const reqProg = db
            .prepare("SELECT unlocked_quality FROM research_progress WHERE user_id = ? AND item_id = ?")
            .get(userId, reqItem.id) as { unlocked_quality: number } | undefined;
          if (!reqProg || reqProg.unlocked_quality < 1) {
            return NextResponse.json({ error: `Unlock ${reqItem.name} first!` }, { status: 400 });
          }
        }
      }

      const user = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number };
      if (user.cash < meta.unlockCost) {
        return NextResponse.json({ error: `Insufficient funds ($${meta.unlockCost.toLocaleString("en-US")} needed).` }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(meta.unlockCost, userId);
        db.prepare(
          "INSERT INTO research_jobs (user_id, item_id, target_quality, start_time, end_time) VALUES (?, ?, 1, ?, ?)"
        ).run(userId, itemId, gameNow, gameNow + meta.unlockDurationSec);
        addTransaction(db, userId, "research", -meta.unlockCost, `Tech Research: ${item.name}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "start") {
      const itemId = Number(body.itemId);
      const item = db.prepare("SELECT id, name, category FROM items WHERE id = ?").get(itemId) as
        | { id: number; name: string; category: string }
        | undefined;
      if (!item) return NextResponse.json({ error: "Item not found." }, { status: 404 });

      const activeJob = db.prepare("SELECT id FROM research_jobs WHERE user_id = ?").get(userId);
      if (activeJob) return NextResponse.json({ error: "A research project is already active." }, { status: 400 });

      const prog = db
        .prepare("SELECT unlocked_quality FROM research_progress WHERE user_id = ? AND item_id = ?")
        .get(userId, itemId) as { unlocked_quality: number } | undefined;

      if (item.category !== "raw" && (!prog || prog.unlocked_quality < 1)) {
        return NextResponse.json({ error: "Unlock this technology in the Research Tree first." }, { status: 400 });
      }

      const currentQ = prog ? prog.unlocked_quality : 1;
      const targetQ = currentQ + 1;
      if (targetQ > 5) return NextResponse.json({ error: "Max quality (Q5) already reached." }, { status: 400 });

      const cfg = RESEARCH_COSTS[targetQ];
      const user = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number };
      if (user.cash < cfg.cost) {
        return NextResponse.json({ error: `Insufficient funds ($${cfg.cost.toLocaleString("en-US")} needed).` }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(cfg.cost, userId);
        db.prepare(
          "INSERT INTO research_jobs (user_id, item_id, target_quality, start_time, end_time) VALUES (?, ?, ?, ?, ?)"
        ).run(userId, itemId, targetQ, gameNow, gameNow + cfg.durationSecRealtime);
        addTransaction(db, userId, "research", -cfg.cost, `Quality Research: ${item.name} Q${targetQ}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "claim") {
      const jobId = Number(body.jobId);
      const job = db
        .prepare("SELECT * FROM research_jobs WHERE id = ? AND user_id = ?")
        .get(jobId, userId) as { id: number; item_id: number; target_quality: number; end_time: number } | undefined;

      if (!job) return NextResponse.json({ error: "Research job not found." }, { status: 404 });
      if (gameNow < job.end_time) return NextResponse.json({ error: "Research not finished yet." }, { status: 400 });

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

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
