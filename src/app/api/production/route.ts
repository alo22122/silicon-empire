import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { addInventory, computeBuildingBonuses, getGameState, type BuildingRow } from "@/lib/game-engine";
import { QUALITY_TIME_MULTIPLIER } from "@/lib/catalog";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const state = getGameState(db);
    const { gameNow, speedMode, activeEvent } = state;

    if (action === "start") {
      const buildingId = Number(body.buildingId);
      const itemId = Number(body.itemId);
      const quality = Math.max(1, Math.min(5, Number(body.quality || 1)));
      const batches = Math.max(1, Math.min(20, Number(body.batches || 1)));

      const building = db
        .prepare("SELECT * FROM buildings WHERE id = ? AND user_id = ?")
        .get(buildingId, userId) as BuildingRow | undefined;
      if (!building) return NextResponse.json({ error: "Building not found." }, { status: 404 });

      const activeJob = db.prepare("SELECT id FROM production_jobs WHERE building_id = ?").get(buildingId);
      if (activeJob) return NextResponse.json({ error: "This facility is already producing." }, { status: 400 });

      const item = db.prepare("SELECT * FROM items WHERE id = ?").get(itemId) as
        | { id: number; slug: string; name: string; category: string; building_type: string; production_time_sec: number }
        | undefined;
      if (!item || item.building_type !== building.building_type) {
        return NextResponse.json({ error: "This item cannot be produced in this facility." }, { status: 400 });
      }

      // Check tech tree & quality unlock (even Tier 1 requires specialization or research unlock!)
      const resRow = db
        .prepare("SELECT unlocked_quality FROM research_progress WHERE user_id = ? AND item_id = ?")
        .get(userId, itemId) as { unlocked_quality: number } | undefined;
      if (!resRow || resRow.unlocked_quality < 1) {
        return NextResponse.json(
          { error: `Unlock ${item.name} in the Research Tree first!` },
          { status: 400 }
        );
      }
      const unlockedQ = resRow ? resRow.unlocked_quality : 1;
      if (quality > unlockedQ) {
        return NextResponse.json(
          { error: `${item.name} is only researched up to Q${unlockedQ}. Research Q${quality} first!` },
          { status: 400 }
        );
      }

      const bonuses = computeBuildingBonuses(db, userId, building, activeEvent);

      const recipes = db
        .prepare(
          `SELECT r.*, i.slug as input_slug, i.name as input_name
           FROM recipes r
           JOIN items i ON r.input_item_id = i.id
           WHERE r.output_item_id = ?`
        )
        .all(itemId) as Array<{
        output_quantity: number;
        input_item_id: number;
        input_quantity: number;
        input_slug: string;
        input_name: string;
      }>;

      const baseOutQty = recipes.length > 0 ? recipes[0].output_quantity : 20; // raw items default 20 per batch
      const totalOutputQty = Math.max(1, Math.round(baseOutQty * batches * bonuses.outputMultiplier));

      // Compute required inputs (respecting efficiency & event power usage)
      const neededInputs: Array<{ itemId: number; name: string; qty: number; minQuality: number }> = [];
      for (const r of recipes) {
        let qty = r.input_quantity * batches * bonuses.inputEfficiencyMultiplier;
        if (r.input_slug === "power" && building.building_type === "assembly" && activeEvent.effects.powerUsageMultiplier) {
          qty *= activeEvent.effects.powerUsageMultiplier;
        }
        // Raw inputs like power/ores only need Q1, components/intermediates need >= quality
        const reqQ = r.input_slug === "power" || quality === 1 ? 1 : quality;
        neededInputs.push({
          itemId: r.input_item_id,
          name: r.input_name,
          qty: Math.max(1, Math.ceil(qty)),
          minQuality: reqQ,
        });
      }

      // Verify & deduct inventory inside transaction
      const tx = db.transaction(() => {
        for (const inp of neededInputs) {
          // Find inventory with >= minQuality (prefer lowest sufficient quality first)
          const invRows = db
            .prepare(
              "SELECT id, quality, quantity FROM inventory WHERE user_id = ? AND item_id = ? AND quality >= ? AND quantity > 0 ORDER BY quality ASC"
            )
            .all(userId, inp.itemId, inp.minQuality) as Array<{ id: number; quality: number; quantity: number }>;

          const totalAvail = invRows.reduce((s, x) => s + x.quantity, 0);
          if (totalAvail < inp.qty) {
            throw new Error(`Not enough ${inp.name} (Q${inp.minQuality}+): ${totalAvail}/${inp.qty} in stock.`);
          }

          let rem = inp.qty;
          for (const row of invRows) {
            if (rem <= 0) break;
            const take = Math.min(rem, row.quantity);
            addInventory(db, userId, inp.itemId, row.quality, -take);
            rem -= take;
          }
        }

        const qTimeMult = QUALITY_TIME_MULTIPLIER[quality] || 1.0;
        const baseTime =
          speedMode === "fast"
            ? Math.max(6, Math.round((item.production_time_sec / 240) * qTimeMult))
            : Math.round(item.production_time_sec * qTimeMult);
        const duration = Math.max(4, Math.round((baseTime * batches) / bonuses.totalSpeedMultiplier));
        const endTime = gameNow + duration;

        db.prepare(
          "INSERT INTO production_jobs (building_id, user_id, item_id, quality, quantity, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?, ?)"
        ).run(buildingId, userId, itemId, quality, totalOutputQty, gameNow, endTime);
      });

      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "claim") {
      const jobId = Number(body.jobId);
      const job = db
        .prepare("SELECT * FROM production_jobs WHERE id = ? AND user_id = ?")
        .get(jobId, userId) as
        | { id: number; item_id: number; quality: number; quantity: number; end_time: number }
        | undefined;

      if (!job) return NextResponse.json({ error: "Production job not found." }, { status: 404 });
      if (gameNow < job.end_time) {
        return NextResponse.json({ error: "Production is not finished yet." }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("DELETE FROM production_jobs WHERE id = ?").run(job.id);
        addInventory(db, userId, job.item_id, job.quality, job.quantity);
      });
      tx();

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
