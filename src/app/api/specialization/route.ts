import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { SPECIALIZATIONS, type SpecializationId } from "@/lib/catalog";
import { addInventory, addTransaction, getGameNow } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await req.json();
    const specId = body.specialization as SpecializationId;
    const spec = SPECIALIZATIONS[specId];
    if (!spec) return NextResponse.json({ error: "Invalid specialization." }, { status: 400 });

    const db = getDb();
    const user = db.prepare("SELECT id, bot_specialty, company_name FROM users WHERE id = ?").get(userId) as
      | { id: number; bot_specialty: string | null; company_name: string }
      | undefined;
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
    if (user.bot_specialty && user.bot_specialty !== "pending") {
      return NextResponse.json({ error: "Specialization already chosen." }, { status: 400 });
    }

    const now = getGameNow(db);
    const tx = db.transaction(() => {
      db.prepare("UPDATE users SET bot_specialty = ?, cash = ? WHERE id = ?").run(spec.id, spec.startingCash, userId);

      for (const s of spec.starterMaterials) {
        const row = db.prepare("SELECT id FROM items WHERE slug = ?").get(s.slug) as { id: number } | undefined;
        if (row) addInventory(db, userId, row.id, 1, s.qty);
      }

      // Unlock ONLY the Tier 1 techs granted by the chosen specialization
      for (const slug of spec.unlockedSlugs) {
        const row = db.prepare("SELECT id FROM items WHERE slug = ?").get(slug) as { id: number } | undefined;
        if (row) {
          db.prepare("INSERT OR IGNORE INTO research_progress (user_id, item_id, unlocked_quality) VALUES (?, ?, 1)").run(
            userId,
            row.id
          );
        }
      }

      addTransaction(db, userId, "specialization", 0, `Selected Specialization: ${spec.name}`, now);
    });
    tx();

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
