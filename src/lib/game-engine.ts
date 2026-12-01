import type { DbClient } from "./db";
import {
  BUILDING_DEFS,
  DAILY_EVENTS,
  POWER_PLANT_CONFIG,
  QUALITY_PRICE_MULTIPLIER,
  STOCK_LIST,
  type BuildingType,
  type DailyEventDef,
} from "./catalog";

const FOOD_SLUGS = new Set([
  "orange_juice",
  "pasteurized_milk",
  "roasted_coffee",
  "artisan_bread",
  "aged_cheese",
  "gourmet_chocolate",
  "espresso_cans",
  "organic_meal_kit",
  "luxury_hamper",
]);

export interface GameStateSnapshot {
  gameNow: number;
  timeOffsetSec: number;
  speedMode: "fast" | "realtime";
  activeEvent: DailyEventDef;
  eventStartedAt: number;
}

export function getGameState(db: DbClient): GameStateSnapshot {
  const rows = db.prepare("SELECT key, value FROM game_state").all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;

  const timeOffsetSec = parseInt(map["time_offset_sec"] || "0", 10) || 0;
  const speedMode = map["speed_mode"] === "realtime" ? "realtime" : "fast";
  const eventSlug = map["active_event_slug"] || DAILY_EVENTS[0].slug;
  const eventStartedAt = parseInt(map["event_started_at"] || "0", 10) || Math.floor(Date.now() / 1000);
  const gameNow = Math.floor(Date.now() / 1000) + timeOffsetSec;

  const activeEvent = DAILY_EVENTS.find((e) => e.slug === eventSlug) || DAILY_EVENTS[0];

  return { gameNow, timeOffsetSec, speedMode, activeEvent, eventStartedAt };
}

export function getGameNow(db: DbClient): number {
  return getGameState(db).gameNow;
}

export function addTransaction(
  db: DbClient,
  userId: number,
  type: string,
  amount: number,
  description: string,
  createdAt?: number
) {
  const ts = createdAt ?? getGameNow(db);
  db.prepare(
    "INSERT INTO transactions (user_id, type, amount, description, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, type, amount, description, ts);
}

export function addInventory(
  db: DbClient,
  userId: number,
  itemId: number,
  quality: number,
  delta: number
) {
  const existing = db
    .prepare("SELECT id, quantity FROM inventory WHERE user_id = ? AND item_id = ? AND quality = ?")
    .get(userId, itemId, quality) as { id: number; quantity: number } | undefined;

  if (existing) {
    const nextQty = existing.quantity + delta;
    if (nextQty < 0) {
      throw new Error("Insufficient inventory in warehouse.");
    }
    if (nextQty === 0) {
      db.prepare("DELETE FROM inventory WHERE id = ?").run(existing.id);
    } else {
      db.prepare("UPDATE inventory SET quantity = ? WHERE id = ?").run(nextQty, existing.id);
    }
  } else {
    if (delta < 0) {
      throw new Error("Insufficient inventory in warehouse.");
    }
    if (delta > 0) {
      db.prepare("INSERT INTO inventory (user_id, item_id, quality, quantity) VALUES (?, ?, ?, ?)").run(
        userId,
        itemId,
        quality,
        delta
      );
    }
  }
}

export interface BuildingRow {
  id: number;
  user_id: number;
  building_type: BuildingType;
  name: string;
  level: number;
  slot_index: number;
  upgrades_json: string;
}

export interface BuildingBonuses {
  sameTypeCount: number;
  specializationSpeedBonus: number;
  totalSpeedMultiplier: number;
  outputMultiplier: number;
  inputEfficiencyMultiplier: number; // < 1.0 means cheaper inputs
  retailRateMultiplier: number;
  retailPriceTolMultiplier: number;
  retailQualityMarginBonus: number;
}

export function computeBuildingBonuses(
  db: DbClient,
  userId: number,
  building: BuildingRow,
  activeEvent?: DailyEventDef
): BuildingBonuses {
  const countRow = db
    .prepare("SELECT COUNT(*) as c FROM buildings WHERE user_id = ? AND building_type = ?")
    .get(userId, building.building_type) as { c: number };

  const sameTypeCount = Math.max(1, countRow.c);
  const specializationSpeedBonus = (sameTypeCount - 1) * 0.1; // +10% per extra same building
  const levelSpeedBonus = (building.level - 1) * 0.15; // +15% per building level

  let upgradesMap: Record<string, number> = {};
  try {
    upgradesMap = JSON.parse(building.upgrades_json || "{}");
  } catch {
    upgradesMap = {};
  }

  const def = BUILDING_DEFS[building.building_type];
  let upgradeSpeed = 0;
  let upgradeOutput = 0;
  let upgradeEfficiency = 0;
  let retailRate = 0;
  let retailPriceTol = 0;
  let retailQualityMargin = 0;

  if (def) {
    for (const upg of def.upgrades) {
      const lvl = upgradesMap[upg.id] || 0;
      if (lvl <= 0) continue;
      const val = lvl * upg.effectPerLevel;
      if (upg.effectType === "speed") upgradeSpeed += val;
      if (upg.effectType === "output") upgradeOutput += val;
      if (upg.effectType === "efficiency") upgradeEfficiency += val;
      if (upg.effectType === "retail_rate") retailRate += val;
      if (upg.effectType === "retail_price_tol") retailPriceTol += val;
      if (upg.effectType === "retail_quality_margin") retailQualityMargin += val;
    }
  }

  const userSpecRow = db
    .prepare("SELECT bot_specialty FROM users WHERE id = ?")
    .get(userId) as { bot_specialty: string | null } | undefined;
  const userSpec = userSpecRow?.bot_specialty || "tech";

  let originSpeedBonus = 0;
  let originOutputBonus = 0;
  let originRetailBonus = 0;
  if (def) {
    if (userSpec === "agri_food" && def.sector === "food_agri") originSpeedBonus = 0.2;
    if (userSpec === "energy_metals" && def.sector === "energy_metals") {
      originSpeedBonus = 0.2;
      if (building.building_type === "metal_foundry") originOutputBonus = 0.1;
    }
    if (userSpec === "tech" && def.sector === "tech") originSpeedBonus = 0.2;
    if (userSpec === "retail" && def.sector === "retail") originRetailBonus = 0.2;
  }

  let eventSpeed = 1.0;
  if (activeEvent) {
    if (building.building_type === "mine" && activeEvent.effects.mineSpeedMultiplier) {
      eventSpeed *= activeEvent.effects.mineSpeedMultiplier;
    }
    if (building.building_type === "chip_fab" && activeEvent.effects.chipSpeedMultiplier) {
      eventSpeed *= activeEvent.effects.chipSpeedMultiplier;
    }
  }

  const execRows = db
    .prepare("SELECT role FROM user_executives WHERE user_id = ?")
    .all(userId) as Array<{ role: string }>;
  const hasCoo = execRows.some((e) => e.role === "coo");
  const hasCmo = execRows.some((e) => e.role === "cmo");

  const totalSpeedMultiplier = (1 + specializationSpeedBonus + levelSpeedBonus + upgradeSpeed + originSpeedBonus + (hasCoo ? 0.15 : 0)) * eventSpeed;
  const outputMultiplier = 1 + upgradeOutput + originOutputBonus + (building.level - 1) * 0.05;
  const inputEfficiencyMultiplier = Math.max(0.55, 1 - upgradeEfficiency);

  return {
    sameTypeCount,
    specializationSpeedBonus,
    totalSpeedMultiplier,
    outputMultiplier,
    inputEfficiencyMultiplier,
    retailRateMultiplier: 1 + retailRate + originRetailBonus + (building.level - 1) * 0.1 + (hasCmo ? 0.2 : 0),
    retailPriceTolMultiplier: 1 + retailPriceTol,
    retailQualityMarginBonus: retailQualityMargin,
  };
}

export function recalculateRetailStores(db: DbClient, userId: number) {
  const state = getGameState(db);
  const { gameNow, speedMode, activeEvent } = state;

  const stocks = db
    .prepare(
      `SELECT rs.*, i.slug, i.base_npc_price, b.building_type, b.level, b.upgrades_json, b.name as building_name, b.slot_index
       FROM retail_stock rs
       JOIN items i ON rs.item_id = i.id
       JOIN buildings b ON rs.building_id = b.id
       WHERE rs.user_id = ?`
    )
    .all(userId) as Array<{
    id: number;
    building_id: number;
    user_id: number;
    item_id: number;
    quality: number;
    quantity: number;
    sell_price: number;
    last_calculated_at: number;
    pending_revenue: number;
    sold_total: number;
    slug: string;
    base_npc_price: number;
    building_type: BuildingType;
    level: number;
    upgrades_json: string;
    building_name: string;
    slot_index: number;
  }>;

  for (const s of stocks) {
    const elapsedSec = Math.max(0, gameNow - s.last_calculated_at);
    if (elapsedSec <= 0 || s.quantity <= 0) {
      if (elapsedSec > 0) {
        db.prepare("UPDATE retail_stock SET last_calculated_at = ? WHERE id = ?").run(gameNow, s.id);
      }
      continue;
    }

    const bonuses = computeBuildingBonuses(
      db,
      userId,
      {
        id: s.building_id,
        user_id: s.user_id,
        building_type: s.building_type,
        name: s.building_name,
        level: s.level,
        slot_index: s.slot_index,
        upgrades_json: s.upgrades_json,
      },
      activeEvent
    );

    const qMult = QUALITY_PRICE_MULTIPLIER[s.quality] || 1.0;
    const expectedPrice =
      s.base_npc_price * qMult * (activeEvent.effects.retailPriceExpectation ?? 1.0) * bonuses.retailPriceTolMultiplier;

    // Price attractiveness factor: if sell_price <= expectedPrice, sells faster; if much higher, slows down
    const priceRatio = expectedPrice / Math.max(1, s.sell_price);
    const clampedRatio = Math.max(0.15, Math.min(2.8, Math.pow(priceRatio, 1.4)));

    // Base units per hour in realtime (e.g. 6 units/hour), or 1 unit per 4 seconds in fast mode
    const baseRatePerHour = 6.0;
    let eventDemand = activeEvent.effects.retailDemandMultiplier ?? 1.0;
    if (s.slug === "ai_server" && activeEvent.effects.aiServerDemandBonus) {
      eventDemand *= activeEvent.effects.aiServerDemandBonus;
    }

    const unitsPerHour = baseRatePerHour * clampedRatio * bonuses.retailRateMultiplier * eventDemand;
    const effectiveHours = speedMode === "fast" ? elapsedSec / 15.0 : elapsedSec / 3600.0;
    const potentialUnits = Math.floor(unitsPerHour * effectiveHours);

    if (potentialUnits > 0) {
      const soldUnits = Math.min(s.quantity, potentialUnits);
      const vipBonus = s.quality >= 3 ? 1 + bonuses.retailQualityMarginBonus : 1.0;
      const revenue = soldUnits * s.sell_price * vipBonus;

      db.prepare(
        `UPDATE retail_stock
         SET quantity = quantity - ?,
             pending_revenue = pending_revenue + ?,
             sold_total = sold_total + ?,
             last_calculated_at = ?
         WHERE id = ?`
      ).run(soldUnits, revenue, soldUnits, gameNow, s.id);
    }
  }
}

export function advanceGameTime(db: DbClient, addSeconds: number) {
  const state = getGameState(db);
  const newOffset = state.timeOffsetSec + addSeconds;
  const newGameNow = Math.floor(Date.now() / 1000) + newOffset;

  db.prepare("UPDATE game_state SET value = ? WHERE key = 'time_offset_sec'").run(String(newOffset));

  // Rotate daily event if >= 24h passed since event_started_at
  if (newGameNow - state.eventStartedAt >= 86400) {
    const idx = DAILY_EVENTS.findIndex((e) => e.slug === state.activeEvent.slug);
    const nextEvent = DAILY_EVENTS[(idx + 1) % DAILY_EVENTS.length];
    db.prepare("UPDATE game_state SET value = ? WHERE key = 'active_event_slug'").run(nextEvent.slug);
    db.prepare("UPDATE game_state SET value = ? WHERE key = 'event_started_at'").run(String(newGameNow));
  }

  // Expire old contracts & spawn fresh ones if active count < 4
  db.prepare("UPDATE npc_contracts SET status = 'expired' WHERE status = 'active' AND expires_at <= ?").run(newGameNow);
  ensureActiveNpcContracts(db, newGameNow);

  // Also run a bot market tick when advancing >= 1 hour
  if (addSeconds >= 3600) {
    runBotTick(db);
  }
}

export function ensureActiveNpcContracts(db: DbClient, gameNow: number) {
  const activeCount = (db.prepare("SELECT COUNT(*) as c FROM npc_contracts WHERE status = 'active'").get() as { c: number }).c;
  if (activeCount >= 4) return;

  const endProducts = db
    .prepare("SELECT id, slug, name, base_npc_price FROM items WHERE category = 'end_product'")
    .all() as Array<{ id: number; slug: string; name: string; base_npc_price: number }>;
  if (endProducts.length === 0) return;

  const clients = [
    "EuroCloud Datacenters",
    "Bundesamt für Digitales",
    "Bavaria Motors AG",
    "Nordic Telecom Group",
    "Alpen Logistics GmbH",
  ];

  const needed = 4 - activeCount;
  const insert = db.prepare(`
    INSERT INTO npc_contracts (title, client_name, item_id, min_quality, quantity_required, reward_total, expires_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
  `);

  for (let i = 0; i < needed; i++) {
    const prod = endProducts[Math.floor(Math.random() * endProducts.length)];
    const minQ = Math.random() < 0.35 ? 2 : 1;
    const qty = 8 + Math.floor(Math.random() * 20);
    const qMult = QUALITY_PRICE_MULTIPLIER[minQ] || 1;
    const reward = Math.round(qty * prod.base_npc_price * qMult * 1.28);
    const client = clients[Math.floor(Math.random() * clients.length)];
    insert.run(
      `Bulk Order: ${prod.name}`,
      client,
      prod.id,
      minQ,
      qty,
      reward,
      gameNow + 86400 * 2
    );
  }
}

export function runBotTick(db: DbClient): string[] {
  const state = getGameState(db);
  const { gameNow, activeEvent } = state;
  const logs: string[] = [];

  const bots = db
    .prepare("SELECT id, company_name, cash, bot_specialty FROM users WHERE is_bot = 1")
    .all() as Array<{ id: number; company_name: string; cash: number; bot_specialty: string }>;

  const items = db
    .prepare("SELECT id, slug, name, category, base_npc_price FROM items")
    .all() as Array<{ id: number; slug: string; name: string; category: string; base_npc_price: number }>;

  for (const bot of bots) {
    // 1. Bots buy reasonably priced sell orders from human players (up to 110% of base_npc_price * Q)
    const humanSellOrders = db
      .prepare(
        `SELECT mo.*, i.name as item_name, i.base_npc_price, i.category
         FROM market_orders mo
         JOIN items i ON mo.item_id = i.id
         JOIN users u ON mo.user_id = u.id
         WHERE mo.order_type = 'sell' AND u.is_bot = 0 AND mo.quantity_remaining > 0`
      )
      .all() as Array<{
      id: number;
      user_id: number;
      item_id: number;
      quality: number;
      quantity_remaining: number;
      price_per_unit: number;
      item_name: string;
      base_npc_price: number;
      category: string;
    }>;

    for (const ord of humanSellOrders) {
      const qMult = QUALITY_PRICE_MULTIPLIER[ord.quality] || 1;
      const maxWillingPrice = ord.base_npc_price * qMult * 1.12;
      const matchesSpecialty =
        (bot.bot_specialty === "end_product" && ord.category === "end_product") ||
        (bot.bot_specialty === "component" && ord.category === "intermediate") ||
        (bot.bot_specialty === "intermediate" && ord.category === "raw");

      if (matchesSpecialty && ord.price_per_unit <= maxWillingPrice && bot.cash > ord.price_per_unit) {
        const buyQty = Math.min(ord.quantity_remaining, Math.max(1, Math.floor(Math.random() * 8) + 2));
        const total = buyQty * ord.price_per_unit;
        if (bot.cash >= total) {
          db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(total, bot.id);
          db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(total, ord.user_id);
          addTransaction(db, ord.user_id, "market_sell", total, `${bot.company_name} purchased ${buyQty}x ${ord.item_name} (Q${ord.quality})`, gameNow);

          const rem = ord.quantity_remaining - buyQty;
          if (rem <= 0) {
            db.prepare("DELETE FROM market_orders WHERE id = ?").run(ord.id);
          } else {
            db.prepare("UPDATE market_orders SET quantity_remaining = ? WHERE id = ?").run(rem, ord.id);
          }
          bot.cash -= total;
          logs.push(`${bot.company_name} purchased ${buyQty}x ${ord.item_name} for $${total.toFixed(0)}`);
        }
      }
    }

    // 2. Bots replenish their own sell orders for their specialty
    const specItems = items.filter((it) => it.category === bot.bot_specialty);
    if (bot.bot_specialty !== "end_product") {
      for (const it of specItems) {
        const existing = db
          .prepare("SELECT id, quantity_remaining FROM market_orders WHERE user_id = ? AND order_type = 'sell' AND item_id = ? AND quality = 1")
          .get(bot.id, it.id) as { id: number; quantity_remaining: number } | undefined;

        let eventPriceFactor = 1.0;
        if (activeEvent.slug === "lithium_shortage" && (it.slug === "lithium" || it.slug === "lithium_cells" || it.slug === "battery")) {
          eventPriceFactor = 1.35;
        }
        const price = Number((it.base_npc_price * eventPriceFactor * (0.94 + Math.random() * 0.1)).toFixed(2));

        if (!existing) {
          const qty = 80 + Math.floor(Math.random() * 120);
          db.prepare(
            "INSERT INTO market_orders (user_id, order_type, item_id, quality, quantity_remaining, price_per_unit, escrow_cash, created_at) VALUES (?, 'sell', ?, 1, ?, ?, 0, ?)"
          ).run(bot.id, it.id, qty, price, gameNow);
          logs.push(`${bot.company_name} listed ${qty}x ${it.name} at $${price} `);
        } else if (existing.quantity_remaining < 40) {
          const addQty = 100;
          db.prepare("UPDATE market_orders SET quantity_remaining = quantity_remaining + ?, price_per_unit = ? WHERE id = ?").run(
            addQty,
            price,
            existing.id
          );
          logs.push(`${bot.company_name} restocked ${it.name} by +${addQty} `);
        }
      }
    } else {
      // MegaRetail Global keeps buy orders for end products fresh
      for (const it of specItems.slice(0, 3)) {
        const existing = db
          .prepare("SELECT id, quantity_remaining FROM market_orders WHERE user_id = ? AND order_type = 'buy' AND item_id = ? AND quality = 1")
          .get(bot.id, it.id) as { id: number; quantity_remaining: number } | undefined;
        if (!existing) {
          const qty = 15 + Math.floor(Math.random() * 15);
          const price = Number((it.base_npc_price * 0.96).toFixed(2));
          db.prepare(
            "INSERT INTO market_orders (user_id, order_type, item_id, quality, quantity_remaining, price_per_unit, escrow_cash, created_at) VALUES (?, 'buy', ?, 1, ?, ?, ?, ?)"
          ).run(bot.id, it.id, qty, price, qty * price, gameNow);
          logs.push(`${bot.company_name} wants ${qty}x ${it.name} at $${price}`);
        }
      }
    }
  }

  return logs;
}

export function recalculatePowerPlants(db: DbClient, userId: number) {
  const { gameNow, activeEvent } = getGameState(db);
  const powerItem = db.prepare("SELECT id FROM items WHERE slug = 'power'").get() as { id: number } | undefined;
  if (!powerItem) return;

  const plants = db
    .prepare(
      "SELECT * FROM buildings WHERE user_id = ? AND building_type IN ('power_plant', 'gas_oil_plant', 'solar_array')"
    )
    .all(userId) as BuildingRow[];

  for (const b of plants) {
    const cfg = POWER_PLANT_CONFIG[b.building_type];
    if (!cfg) continue;

    let stateRow = db
      .prepare("SELECT * FROM power_plant_state WHERE building_id = ?")
      .get(b.id) as { building_id: number; last_tick: number; active: number; status_msg: string } | undefined;

    if (!stateRow) {
      db.prepare(
        "INSERT INTO power_plant_state (building_id, last_tick, active, status_msg) VALUES (?, ?, 1, 'Active · Generating')"
      ).run(b.id, gameNow);
      stateRow = { building_id: b.id, last_tick: gameNow, active: 1, status_msg: "Active · Generating" };
    }

    if (stateRow.active === 0) {
      db.prepare("UPDATE power_plant_state SET last_tick = ?, status_msg = 'Paused' WHERE building_id = ?").run(
        gameNow,
        b.id
      );
      continue;
    }

    const bonuses = computeBuildingBonuses(db, userId, b, activeEvent);
    const effectiveCycleSec = Math.max(20, Math.round(cfg.cycleSec / bonuses.totalSpeedMultiplier));
    const elapsed = Math.max(0, gameNow - stateRow.last_tick);
    const cycles = Math.min(120, Math.floor(elapsed / effectiveCycleSec));

    if (cycles <= 0) {
      if (cfg.fuelSlug) {
        const fuelItem = db.prepare("SELECT id, name FROM items WHERE slug = ?").get(cfg.fuelSlug) as
          | { id: number; name: string }
          | undefined;
        const fuelPerCycle = Math.max(1, Math.ceil(cfg.fuelQty * bonuses.inputEfficiencyMultiplier));
        const inv = fuelItem
          ? (db
              .prepare("SELECT quantity FROM inventory WHERE user_id = ? AND item_id = ? AND quality = 1")
              .get(userId, fuelItem.id) as { quantity: number } | undefined)
          : undefined;
        const msg = !inv || inv.quantity < fuelPerCycle ? `Waiting for ${fuelItem?.name || cfg.fuelSlug}` : "Active · Generating";
        if (msg !== stateRow.status_msg) {
          db.prepare("UPDATE power_plant_state SET status_msg = ? WHERE building_id = ?").run(msg, b.id);
        }
      }
      continue;
    }

    if (cfg.fuelSlug) {
      const fuelItem = db.prepare("SELECT id, name FROM items WHERE slug = ?").get(cfg.fuelSlug) as
        | { id: number; name: string }
        | undefined;
      if (!fuelItem) continue;
      const fuelPerCycle = Math.max(1, Math.ceil(cfg.fuelQty * bonuses.inputEfficiencyMultiplier));
      const inv = db
        .prepare("SELECT quantity FROM inventory WHERE user_id = ? AND item_id = ? AND quality = 1")
        .get(userId, fuelItem.id) as { quantity: number } | undefined;
      const availFuel = inv?.quantity || 0;
      const possibleCycles = Math.min(cycles, Math.floor(availFuel / fuelPerCycle));

      if (possibleCycles <= 0) {
        db.prepare("UPDATE power_plant_state SET last_tick = ?, status_msg = ? WHERE building_id = ?").run(
          gameNow,
          `Out of ${fuelItem.name}`,
          b.id
        );
        continue;
      }

      const fuelUsed = possibleCycles * fuelPerCycle;
      const powerOut = Math.max(1, Math.round(possibleCycles * cfg.outputQty * bonuses.outputMultiplier));
      addInventory(db, userId, fuelItem.id, 1, -fuelUsed);
      addInventory(db, userId, powerItem.id, 1, powerOut);
      db.prepare("UPDATE power_plant_state SET last_tick = ?, status_msg = 'Active · Generating' WHERE building_id = ?").run(
        stateRow.last_tick + possibleCycles * effectiveCycleSec,
        b.id
      );
    } else {
      // Zero-fuel renewable (Solar & Battery Park)
      const powerOut = Math.max(1, Math.round(cycles * cfg.outputQty * bonuses.outputMultiplier));
      addInventory(db, userId, powerItem.id, 1, powerOut);
      db.prepare("UPDATE power_plant_state SET last_tick = ?, status_msg = 'Active · Clean Solar' WHERE building_id = ?").run(
        stateRow.last_tick + cycles * effectiveCycleSec,
        b.id
      );
    }
  }
}

export function computeUserNetWorth(db: DbClient, userId: number): {
  cash: number;
  buildingsValue: number;
  inventoryValue: number;
  netWorth: number;
} {
  const user = db.prepare("SELECT cash FROM users WHERE id = ?").get(userId) as { cash: number } | undefined;
  const cash = user?.cash || 0;
  const bRows = db.prepare("SELECT building_type, level FROM buildings WHERE user_id = ?").all(userId) as Array<{
    building_type: BuildingType;
    level: number;
  }>;
  let buildingsValue = 0;
  for (const b of bRows) {
    const def = BUILDING_DEFS[b.building_type];
    buildingsValue += (def?.buildCost || 10000) * b.level;
  }
  const invRows = db
    .prepare(
      `SELECT inv.quantity, inv.quality, i.base_npc_price
       FROM inventory inv JOIN items i ON inv.item_id = i.id
       WHERE inv.user_id = ? AND inv.quantity > 0`
    )
    .all(userId) as Array<{ quantity: number; quality: number; base_npc_price: number }>;
  let inventoryValue = 0;
  for (const r of invRows) {
    inventoryValue += r.quantity * r.base_npc_price * (QUALITY_PRICE_MULTIPLIER[r.quality] || 1);
  }
  return {
    cash,
    buildingsValue: Math.round(buildingsValue),
    inventoryValue: Math.round(inventoryValue),
    netWorth: Math.round(cash + buildingsValue + inventoryValue),
  };
}

export function getStockPrice(ticker: string, tickNumber: number): number {
  const def = STOCK_LIST.find((s) => s.ticker === ticker);
  if (!def) return 100;
  const seed = ticker.charCodeAt(0) + ticker.charCodeAt(1);
  const wave = Math.sin((tickNumber + seed) * 0.35) * 0.14 + Math.cos((tickNumber + seed) * 0.17) * 0.08;
  return Number((def.basePrice * (1 + wave)).toFixed(2));
}

export function runEconomicTick(db: DbClient, userId: number): { tickCount: number; nextTickInSec: number } {
  const { gameNow } = getGameState(db);
  const tickCount = Math.floor(gameNow / 60);
  const nextTickInSec = 60 - (gameNow % 60);

  const key = `last_econ_tick_${userId}`;
  const row = db.prepare("SELECT value FROM game_state WHERE key = ?").get(key) as { value: string } | undefined;
  const lastTick = row ? parseInt(row.value, 10) || tickCount : tickCount;

  if (!row) {
    db.prepare("INSERT OR REPLACE INTO game_state (key, value) VALUES (?, ?)").run(key, String(tickCount));
    return { tickCount, nextTickInSec };
  }

  const elapsedTicks = Math.min(60, Math.max(0, tickCount - lastTick));
  if (elapsedTicks <= 0) {
    return { tickCount, nextTickInSec };
  }

  const hasCfo = Boolean(
    db.prepare("SELECT 1 FROM user_executives WHERE user_id = ? AND role = 'cfo'").get(userId)
  );

  // 1. Loan interest per tick
  const loans = db.prepare("SELECT * FROM user_loans WHERE user_id = ?").all(userId) as Array<{
    id: number;
    principal: number;
    interest_rate: number;
  }>;
  let totalInterest = 0;
  for (const ln of loans) {
    totalInterest += ln.principal * ln.interest_rate * (hasCfo ? 0.8 : 1.0) * elapsedTicks;
  }
  if (totalInterest > 0.5) {
    const rounded = Number(totalInterest.toFixed(2));
    db.prepare("UPDATE users SET cash = MAX(0, cash - ?) WHERE id = ?").run(rounded, userId);
    addTransaction(db, userId, "loan_interest", -rounded, `Loan Interest (${elapsedTicks} tick${elapsedTicks > 1 ? "s" : ""})`, gameNow);
  }

  // 2. Stock dividends per tick
  const holdings = db.prepare("SELECT ticker, shares FROM stock_holdings WHERE user_id = ? AND shares > 0").all(userId) as Array<{
    ticker: string;
    shares: number;
  }>;
  let totalDiv = 0;
  for (const h of holdings) {
    const st = STOCK_LIST.find((s) => s.ticker === h.ticker);
    if (st) totalDiv += h.shares * st.dividendPerTick * (hasCfo ? 1.25 : 1.0) * elapsedTicks;
  }
  if (totalDiv > 0.5) {
    const rounded = Number(totalDiv.toFixed(2));
    db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(rounded, userId);
    addTransaction(db, userId, "dividend", rounded, `Stock Dividends (${elapsedTicks} tick${elapsedTicks > 1 ? "s" : ""})`, gameNow);
  }

  // 3. Auto-Restock Store Route
  const autoRestock = db
    .prepare("SELECT enabled FROM auto_routes WHERE user_id = ? AND route_type = 'auto_restock'")
    .get(userId) as { enabled: number } | undefined;
  if (autoRestock?.enabled === 1) {
    const stores = db
      .prepare("SELECT id, building_type FROM buildings WHERE user_id = ? AND building_type IN ('supermarket', 'tech_store')")
      .all(userId) as Array<{ id: number; building_type: string }>;
    if (stores.length > 0) {
      const endInv = db
        .prepare(
          `SELECT inv.item_id, inv.quality, inv.quantity, i.slug, i.base_npc_price
           FROM inventory inv JOIN items i ON inv.item_id = i.id
           WHERE inv.user_id = ? AND inv.quantity > 0 AND i.category = 'end_product'`
        )
        .all(userId) as Array<{ item_id: number; quality: number; quantity: number; slug: string; base_npc_price: number }>;

      for (const item of endInv) {
        const isFood = FOOD_SLUGS.has(item.slug);
        const targetStore = stores.find((s) => (isFood ? s.building_type === "supermarket" : s.building_type === "tech_store"));
        if (!targetStore) continue;

        addInventory(db, userId, item.item_id, item.quality, -item.quantity);
        const ex = db
          .prepare("SELECT id FROM retail_stock WHERE building_id = ? AND item_id = ? AND quality = ?")
          .get(targetStore.id, item.item_id, item.quality) as { id: number } | undefined;
        if (ex) {
          db.prepare("UPDATE retail_stock SET quantity = quantity + ? WHERE id = ?").run(item.quantity, ex.id);
        } else {
          const price = Number((item.base_npc_price * (QUALITY_PRICE_MULTIPLIER[item.quality] || 1)).toFixed(2));
          db.prepare(
            "INSERT INTO retail_stock (building_id, user_id, item_id, quality, quantity, sell_price, last_calculated_at, pending_revenue, sold_total) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)"
          ).run(targetStore.id, userId, item.item_id, item.quality, item.quantity, price, gameNow);
        }
      }
    }
  }

  db.prepare("INSERT OR REPLACE INTO game_state (key, value) VALUES (?, ?)").run(key, String(tickCount));
  return { tickCount, nextTickInSec };
}
