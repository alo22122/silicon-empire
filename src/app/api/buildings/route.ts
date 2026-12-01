import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { BUILDING_DEFS, SLOT_EXPANSION_COSTS, type BuildingType } from "@/lib/catalog";
import { addInventory, addTransaction, getGameNow } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const gameNow = getGameNow(db);

    const user = db.prepare("SELECT id, cash, max_slots FROM users WHERE id = ?").get(userId) as {
      id: number;
      cash: number;
      max_slots: number;
    };

    if (action === "build") {
      const buildingType = body.buildingType as BuildingType;
      const slotIndex = Number(body.slotIndex);
      const def = BUILDING_DEFS[buildingType];
      if (!def) return NextResponse.json({ error: "Unbekannter Gebäudetyp." }, { status: 400 });
      if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= user.max_slots) {
        return NextResponse.json({ error: "Ungültiger Bauplatz." }, { status: 400 });
      }

      const occupied = db
        .prepare("SELECT id FROM buildings WHERE user_id = ? AND slot_index = ?")
        .get(userId, slotIndex);
      if (occupied) return NextResponse.json({ error: "Bauplatz bereits belegt." }, { status: 400 });

      if (user.cash < def.buildCost) {
        return NextResponse.json({ error: `Nicht genug Kapital ($${def.buildCost.toLocaleString()} benötigt).` }, { status: 400 });
      }

      const countSame = (
        db.prepare("SELECT COUNT(*) as c FROM buildings WHERE user_id = ? AND building_type = ?").get(userId, buildingType) as {
          c: number;
        }
      ).c;

      const tx = db.transaction(() => {
        for (const mat of def.buildMaterials) {
          const itemRow = db.prepare("SELECT id, name FROM items WHERE slug = ?").get(mat.itemSlug) as
            | { id: number; name: string }
            | undefined;
          if (!itemRow) continue;
          const invRows = db
            .prepare(
              "SELECT quality, quantity FROM inventory WHERE user_id = ? AND item_id = ? AND quantity > 0 ORDER BY quality ASC"
            )
            .all(userId, itemRow.id) as Array<{ quality: number; quantity: number }>;
          const totalAvail = invRows.reduce((s, r) => s + r.quantity, 0);
          if (totalAvail < mat.qty) {
            throw new Error(`Baumaterial fehlt: ${mat.qty}× ${itemRow.name} (${totalAvail} im Lager).`);
          }
          let rem = mat.qty;
          for (const row of invRows) {
            if (rem <= 0) break;
            const take = Math.min(rem, row.quantity);
            addInventory(db, userId, itemRow.id, row.quality, -take);
            rem -= take;
          }
        }

        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(def.buildCost, userId);
        db.prepare(
          "INSERT INTO buildings (user_id, building_type, name, level, slot_index, upgrades_json) VALUES (?, ?, ?, 1, ?, '{}')"
        ).run(userId, buildingType, `${def.name} #${countSame + 1}`, slotIndex);
        addTransaction(db, userId, "build", -def.buildCost, `Neubau: ${def.name} #${countSame + 1}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "upgrade_level") {
      const buildingId = Number(body.buildingId);
      const b = db.prepare("SELECT * FROM buildings WHERE id = ? AND user_id = ?").get(buildingId, userId) as
        | { id: number; building_type: BuildingType; name: string; level: number }
        | undefined;
      if (!b) return NextResponse.json({ error: "Gebäude nicht gefunden." }, { status: 404 });
      if (b.level >= 5) return NextResponse.json({ error: "Maximales Gebäude-Level (5) erreicht." }, { status: 400 });

      const def = BUILDING_DEFS[b.building_type];
      const cost = Math.round(def.buildCost * (0.75 * b.level));
      if (user.cash < cost) {
        return NextResponse.json({ error: `Nicht genug Kapital ($${cost.toLocaleString()} benötigt).` }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(cost, userId);
        db.prepare("UPDATE buildings SET level = level + 1 WHERE id = ?").run(buildingId);
        addTransaction(db, userId, "upgrade", -cost, `Ausbau ${b.name} auf Level ${b.level + 1}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "buy_module") {
      const buildingId = Number(body.buildingId);
      const upgradeId = String(body.upgradeId || "");
      const b = db.prepare("SELECT * FROM buildings WHERE id = ? AND user_id = ?").get(buildingId, userId) as
        | { id: number; building_type: BuildingType; name: string; upgrades_json: string }
        | undefined;
      if (!b) return NextResponse.json({ error: "Gebäude nicht gefunden." }, { status: 404 });

      const def = BUILDING_DEFS[b.building_type];
      const upg = def.upgrades.find((u) => u.id === upgradeId);
      if (!upg) return NextResponse.json({ error: "Upgrade nicht gefunden." }, { status: 400 });

      const map: Record<string, number> = JSON.parse(b.upgrades_json || "{}");
      const currentLvl = map[upgradeId] || 0;
      if (currentLvl >= upg.maxLevel) {
        return NextResponse.json({ error: "Upgrade bereits auf Maximalstufe." }, { status: 400 });
      }

      const cost = Math.round(upg.baseCost * (currentLvl + 1));
      if (user.cash < cost) {
        return NextResponse.json({ error: `Nicht genug Kapital ($${cost.toLocaleString()} benötigt).` }, { status: 400 });
      }

      map[upgradeId] = currentLvl + 1;
      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(cost, userId);
        db.prepare("UPDATE buildings SET upgrades_json = ? WHERE id = ?").run(JSON.stringify(map), buildingId);
        addTransaction(db, userId, "upgrade", -cost, `Modul ${upg.name} (Stufe ${currentLvl + 1}) in ${b.name}`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "expand_slot") {
      if (user.max_slots >= 12) {
        return NextResponse.json({ error: "Maximale Bauplatz-Anzahl (12) erreicht." }, { status: 400 });
      }
      const nextSlot = user.max_slots + 1;
      const cost = SLOT_EXPANSION_COSTS[nextSlot] || 100000;
      if (user.cash < cost) {
        return NextResponse.json({ error: `Nicht genug Kapital ($${cost.toLocaleString()} benötigt).` }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ?, max_slots = ? WHERE id = ?").run(cost, nextSlot, userId);
        addTransaction(db, userId, "expand", -cost, `Firmengelände auf ${nextSlot} Bauplätze erweitert`, gameNow);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
