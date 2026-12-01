import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { STOCK_LIST } from "@/lib/catalog";
import {
  computeBuildingBonuses,
  computeUserNetWorth,
  ensureActiveNpcContracts,
  getGameState,
  getStockPrice,
  recalculatePowerPlants,
  recalculateRetailStores,
  runEconomicTick,
  type BuildingRow,
} from "@/lib/game-engine";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    const db = getDb();

    if (!userId) {
      return NextResponse.json({ authenticated: false });
    }

    const user = db
      .prepare(
        "SELECT id, username, company_name, cash, max_slots, COALESCE(bot_specialty, 'tech') as specialization, created_at FROM users WHERE id = ? AND is_bot = 0"
      )
      .get(userId) as
      | { id: number; username: string; company_name: string; cash: number; max_slots: number; specialization: string; created_at: number }
      | undefined;

    if (!user) {
      return NextResponse.json({ authenticated: false });
    }

    // Lazy-evaluate retail store sales and always-active power plants
    recalculateRetailStores(db, userId);
    recalculatePowerPlants(db, userId);

    let gameState = getGameState(db);

    // Automatic 24h daily event rotation
    if (gameState.gameNow - gameState.eventStartedAt >= 86400) {
      const { DAILY_EVENTS } = await import("@/lib/catalog");
      const idx = DAILY_EVENTS.findIndex((e) => e.slug === gameState.activeEvent.slug);
      const nextEvent = DAILY_EVENTS[(idx + 1) % DAILY_EVENTS.length];
      db.prepare("UPDATE game_state SET value = ? WHERE key = 'active_event_slug'").run(nextEvent.slug);
      db.prepare("UPDATE game_state SET value = ? WHERE key = 'event_started_at'").run(String(gameState.gameNow));
      gameState = getGameState(db);
    }

    // Automatic AI bot market tick every 5 minutes
    const lastBotRow = db.prepare("SELECT value FROM game_state WHERE key = 'last_bot_tick'").get() as
      | { value: string }
      | undefined;
    const lastBotTick = parseInt(lastBotRow?.value || "0", 10) || 0;
    if (gameState.gameNow - lastBotTick >= 300) {
      const { runBotTick } = await import("@/lib/game-engine");
      runBotTick(db);
      db.prepare("INSERT OR REPLACE INTO game_state (key, value) VALUES ('last_bot_tick', ?)").run(
        String(gameState.gameNow)
      );
    }

    db.prepare("UPDATE npc_contracts SET status = 'expired' WHERE status = 'active' AND expires_at <= ?").run(
      gameState.gameNow
    );
    ensureActiveNpcContracts(db, gameState.gameNow);

    const items = db.prepare("SELECT * FROM items ORDER BY id ASC").all();
    const recipes = db
      .prepare(
        `SELECT r.*, i.slug as input_slug, i.name as input_name, i.unit_label as input_unit
         FROM recipes r
         JOIN items i ON r.input_item_id = i.id`
      )
      .all();

    const rawBuildings = db
      .prepare("SELECT * FROM buildings WHERE user_id = ? ORDER BY slot_index ASC")
      .all(userId) as BuildingRow[];

    const powerStateRows = db
      .prepare("SELECT building_id, last_tick, active, status_msg FROM power_plant_state")
      .all() as Array<{ building_id: number; last_tick: number; active: number; status_msg: string }>;
    const powerStateMap = new Map(powerStateRows.map((p) => [p.building_id, p]));

    const buildings = rawBuildings.map((b) => {
      const ps = powerStateMap.get(b.id);
      return {
        ...b,
        upgrades: JSON.parse(b.upgrades_json || "{}"),
        bonuses: computeBuildingBonuses(db, userId, b, gameState.activeEvent),
        powerState: ps ? { active: ps.active === 1, statusMsg: ps.status_msg, lastTick: ps.last_tick } : null,
      };
    });

    const productionJobs = db
      .prepare(
        `SELECT pj.*, i.name as item_name, i.slug as item_slug, i.unit_label
         FROM production_jobs pj
         JOIN items i ON pj.item_id = i.id
         WHERE pj.user_id = ?
         ORDER BY pj.end_time ASC`
      )
      .all(userId);

    const inventory = db
      .prepare(
        `SELECT inv.*, i.slug, i.name, i.category, i.base_npc_price, i.unit_label
         FROM inventory inv
         JOIN items i ON inv.item_id = i.id
         WHERE inv.user_id = ? AND inv.quantity > 0
         ORDER BY i.id ASC, inv.quality ASC`
      )
      .all(userId);

    const retailStock = db
      .prepare(
        `SELECT rs.*, i.name as item_name, i.slug as item_slug, i.base_npc_price, b.name as building_name
         FROM retail_stock rs
         JOIN items i ON rs.item_id = i.id
         JOIN buildings b ON rs.building_id = b.id
         WHERE rs.user_id = ?
         ORDER BY rs.building_id ASC, i.id ASC`
      )
      .all(userId);

    const marketOrders = db
      .prepare(
        `SELECT mo.*, i.name as item_name, i.slug as item_slug, i.category, i.base_npc_price, i.unit_label,
                u.company_name as trader_name, u.is_bot as trader_is_bot
         FROM market_orders mo
         JOIN items i ON mo.item_id = i.id
         JOIN users u ON mo.user_id = u.id
         WHERE mo.quantity_remaining > 0
         ORDER BY mo.order_type DESC, mo.price_per_unit ASC, mo.created_at DESC`
      )
      .all();

    const npcContracts = db
      .prepare(
        `SELECT nc.*, i.name as item_name, i.slug as item_slug, i.unit_label
         FROM npc_contracts nc
         JOIN items i ON nc.item_id = i.id
         WHERE nc.status = 'active'
         ORDER BY nc.expires_at ASC`
      )
      .all();

    const researchProgress = db
      .prepare("SELECT item_id, unlocked_quality FROM research_progress WHERE user_id = ?")
      .all(userId);

    const researchJobs = db
      .prepare(
        `SELECT rj.*, i.name as item_name
         FROM research_jobs rj
         JOIN items i ON rj.item_id = i.id
         WHERE rj.user_id = ?`
      )
      .all(userId);

    const transactions = db
      .prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 30")
      .all(userId);

    const bots = db
      .prepare("SELECT id, company_name, cash, bot_specialty FROM users WHERE is_bot = 1")
      .all();

    const leaderboard = db
      .prepare(
        `SELECT u.id, u.company_name, u.cash, u.is_bot, COALESCE(u.bot_specialty, 'tech') as specialization,
                (SELECT COUNT(*) FROM buildings b WHERE b.user_id = u.id) as building_count,
                COALESCE((SELECT SUM(inv.quantity * it.base_npc_price) FROM inventory inv JOIN items it ON inv.item_id = it.id WHERE inv.user_id = u.id), 0) as inv_value,
                s.tag as syndicate_tag
         FROM users u
         LEFT JOIN syndicate_members sm ON sm.user_id = u.id
         LEFT JOIN syndicates s ON s.id = sm.syndicate_id
         ORDER BY (u.cash + inv_value) DESC
         LIMIT 25`
      )
      .all();

    const chatMessages = db
      .prepare(
        `SELECT cm.id, cm.channel, cm.message, cm.created_at, u.company_name, u.is_bot, s.tag as syndicate_tag
         FROM chat_messages cm
         JOIN users u ON cm.user_id = u.id
         LEFT JOIN syndicate_members sm ON sm.user_id = u.id
         LEFT JOIN syndicates s ON s.id = sm.syndicate_id
         ORDER BY cm.id DESC
         LIMIT 40`
      )
      .all()
      .reverse();

    const syndicates = db
      .prepare(
        `SELECT s.id, s.name, s.tag, s.description, COUNT(sm.user_id) as member_count
         FROM syndicates s
         LEFT JOIN syndicate_members sm ON sm.syndicate_id = s.id
         GROUP BY s.id
         ORDER BY member_count DESC, s.id DESC`
      )
      .all();

    const mySynRow = db
      .prepare("SELECT syndicate_id FROM syndicate_members WHERE user_id = ?")
      .get(userId) as { syndicate_id: number } | undefined;

    const claimedMilestones = (
      db.prepare("SELECT milestone_id FROM user_milestones WHERE user_id = ?").all(userId) as Array<{
        milestone_id: string;
      }>
    ).map((r) => r.milestone_id);

    const netWorthBreakdown = computeUserNetWorth(db, userId);

    const tickInfo = runEconomicTick(db, userId);

    const loans = db.prepare("SELECT id, principal, interest_rate, created_at FROM user_loans WHERE user_id = ?").all(userId);
    const executives = db.prepare("SELECT role, level, hired_at FROM user_executives WHERE user_id = ?").all(userId);
    const holdingsRows = db
      .prepare("SELECT ticker, shares, avg_price FROM stock_holdings WHERE user_id = ?")
      .all(userId) as Array<{ ticker: string; shares: number; avg_price: number }>;
    const holdingsMap = new Map(holdingsRows.map((h) => [h.ticker, h]));
    const stocks = STOCK_LIST.map((s) => {
      const h = holdingsMap.get(s.ticker);
      return {
        ticker: s.ticker,
        name: s.name,
        sector: s.sector,
        currentPrice: getStockPrice(s.ticker, tickInfo.tickCount),
        dividendPerTick: s.dividendPerTick,
        sharesOwned: h?.shares || 0,
        avgPrice: h?.avg_price || 0,
      };
    });
    const autoRestockRow = db
      .prepare("SELECT enabled FROM auto_routes WHERE user_id = ? AND route_type = 'auto_restock'")
      .get(userId) as { enabled: number } | undefined;

    return NextResponse.json({
      authenticated: true,
      user: { ...user, is_admin: user.username === "admin" },
      gameState,
      items,
      recipes,
      buildings,
      productionJobs,
      inventory,
      retailStock,
      marketOrders,
      npcContracts,
      researchProgress,
      researchJobs,
      transactions,
      bots,
      leaderboard,
      chatMessages,
      syndicates,
      mySyndicateId: mySynRow?.syndicate_id || null,
      claimedMilestones,
      netWorthBreakdown,
      tickInfo,
      loans,
      executives,
      stocks,
      autoRestockEnabled: autoRestockRow?.enabled === 1,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
