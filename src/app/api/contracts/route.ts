import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { addInventory, addTransaction, ensureActiveNpcContracts, getGameState } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

    const body = await req.json();
    const contractId = Number(body.contractId);
    const db = getDb();
    const { gameNow, activeEvent } = getGameState(db);

    const contract = db
      .prepare(
        `SELECT nc.*, i.name as item_name, i.slug as item_slug
         FROM npc_contracts nc
         JOIN items i ON nc.item_id = i.id
         WHERE nc.id = ? AND nc.status = 'active'`
      )
      .get(contractId) as
      | {
          id: number;
          title: string;
          client_name: string;
          item_id: number;
          min_quality: number;
          quantity_required: number;
          reward_total: number;
          expires_at: number;
          item_name: string;
          item_slug: string;
        }
      | undefined;

    if (!contract) {
      return NextResponse.json({ error: "Ausschreibung nicht mehr aktiv." }, { status: 404 });
    }
    if (gameNow > contract.expires_at) {
      db.prepare("UPDATE npc_contracts SET status = 'expired' WHERE id = ?").run(contract.id);
      return NextResponse.json({ error: "Frist für diesen Auftrag ist abgelaufen." }, { status: 400 });
    }

    const invRows = db
      .prepare(
        "SELECT id, quality, quantity FROM inventory WHERE user_id = ? AND item_id = ? AND quality >= ? AND quantity > 0 ORDER BY quality ASC"
      )
      .all(userId, contract.item_id, contract.min_quality) as Array<{ id: number; quality: number; quantity: number }>;

    const totalAvail = invRows.reduce((s, r) => s + r.quantity, 0);
    if (totalAvail < contract.quantity_required) {
      return NextResponse.json(
        { error: `Nicht genug ${contract.item_name} (Q${contract.min_quality}+): ${totalAvail}/${contract.quantity_required}.` },
        { status: 400 }
      );
    }

    const bonusMult =
      contract.item_slug === "ai_server" && activeEvent.effects.aiServerDemandBonus
        ? activeEvent.effects.aiServerDemandBonus
        : 1.0;
    const finalReward = Math.round(contract.reward_total * bonusMult);

    const tx = db.transaction(() => {
      let rem = contract.quantity_required;
      for (const row of invRows) {
        if (rem <= 0) break;
        const take = Math.min(rem, row.quantity);
        addInventory(db, userId, contract.item_id, row.quality, -take);
        rem -= take;
      }

      db.prepare("UPDATE npc_contracts SET status = 'completed', claimed_by_user_id = ? WHERE id = ?").run(
        userId,
        contract.id
      );
      db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(finalReward, userId);
      addTransaction(
        db,
        userId,
        "npc_contract",
        finalReward,
        `NPC-Auftrag erfüllt: ${contract.title} (${contract.client_name})`,
        gameNow
      );
      ensureActiveNpcContracts(db, gameNow);
    });

    tx();
    return NextResponse.json({ ok: true, reward: finalReward });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
