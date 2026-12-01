import type Database from "better-sqlite3";
import { hashPassword } from "./auth";

interface SeedItem {
  slug: string;
  name: string;
  category: "raw" | "intermediate" | "component" | "end_product";
  base_npc_price: number;
  production_time_sec: number;
  building_type: string;
  unit_label: string;
  description: string;
}

const ITEMS: SeedItem[] = [
  // Tier 1: Rohstoffe & Energie
  { slug: "power", name: "Strom", category: "raw", base_npc_price: 2.5, production_time_sec: 1200, building_type: "power_plant", unit_label: "kWh", description: "Industriestrom für jede Produktionslinie." },
  { slug: "quartz_sand", name: "Quarzsand", category: "raw", base_npc_price: 8, production_time_sec: 1500, building_type: "mine", unit_label: "t", description: "Hochreiner Sand als Basis für Silizium." },
  { slug: "copper_ore", name: "Kupfererz", category: "raw", base_npc_price: 12, production_time_sec: 1800, building_type: "mine", unit_label: "t", description: "Erz für Leiterbahnen und Gehäuse." },
  { slug: "lithium", name: "Lithium", category: "raw", base_npc_price: 22, production_time_sec: 2400, building_type: "mine", unit_label: "kg", description: "Leichtmetall für moderne Energiespeicher." },
  { slug: "rare_earths", name: "Seltene Erden", category: "raw", base_npc_price: 45, production_time_sec: 3000, building_type: "mine", unit_label: "kg", description: "Unverzichtbar für Displays, Chips und E-Motoren." },
  { slug: "crude_oil", name: "Rohöl", category: "raw", base_npc_price: 18, production_time_sec: 1800, building_type: "oil_rig", unit_label: "bbl", description: "Rohstoff für technische Kunststoffe." },

  // Tier 2: Veredelte Materialien
  { slug: "pure_silicon", name: "Reines Silizium", category: "intermediate", base_npc_price: 34, production_time_sec: 2700, building_type: "refinery", unit_label: "Wafer", description: "Polysilizium für Halbleiter und Displays." },
  { slug: "copper_wire", name: "Kupferdraht", category: "intermediate", base_npc_price: 28, production_time_sec: 2100, building_type: "refinery", unit_label: "Rollen", description: "Fein gezogene Leitungen für Platinen." },
  { slug: "plastics", name: "Kunststoffe", category: "intermediate", base_npc_price: 32, production_time_sec: 2400, building_type: "chemical_plant", unit_label: "kg", description: "Hochfeste Polymere für Gehäuse und Isolierung." },
  { slug: "lithium_cells", name: "Lithium-Zellen", category: "intermediate", base_npc_price: 68, production_time_sec: 3600, building_type: "chemical_plant", unit_label: "Zellen", description: "Vorstufe für leistungsfähige Akkupacks." },

  // Tier 3: Bauteile
  { slug: "microchip", name: "Mikrochips (CPU)", category: "component", base_npc_price: 120, production_time_sec: 5400, building_type: "chip_fab", unit_label: "Stk", description: "Rechenkerne im Nanometer-Verfahren." },
  { slug: "display", name: "Displays", category: "component", base_npc_price: 110, production_time_sec: 4800, building_type: "component_plant", unit_label: "Stk", description: "Hochauflösende OLED-Panels." },
  { slug: "battery", name: "Akkus", category: "component", base_npc_price: 135, production_time_sec: 4200, building_type: "component_plant", unit_label: "Stk", description: "Kompakte Schnelllade-Akkus." },
  { slug: "mainboard", name: "Mainboards", category: "component", base_npc_price: 240, production_time_sec: 6000, building_type: "chip_fab", unit_label: "Stk", description: "Mehrlagige Hauptplatinen mit integrierter CPU." },
  { slug: "casing", name: "Gehäuse", category: "component", base_npc_price: 65, production_time_sec: 3000, building_type: "component_plant", unit_label: "Stk", description: "Präzisionsgefertigte Aluminium-Polymer-Gehäuse." },

  // Tier 4: Endprodukte
  { slug: "budget_phone", name: "Budget-Smartphone", category: "end_product", base_npc_price: 490, production_time_sec: 7200, building_type: "assembly", unit_label: "Stk", description: "Massentaugliches Smartphone für den Einzelhandel." },
  { slug: "flagship_phone", name: "Flaggschiff-Smartphone", category: "end_product", base_npc_price: 1050, production_time_sec: 10800, building_type: "assembly", unit_label: "Stk", description: "Premium-Gerät mit High-End-Platine und OLED." },
  { slug: "gaming_laptop", name: "Gaming-Laptop", category: "end_product", base_npc_price: 1650, production_time_sec: 12600, building_type: "assembly", unit_label: "Stk", description: "Mobiles Kraftpaket für Enthusiasten." },
  { slug: "ai_server", name: "KI-Server", category: "end_product", base_npc_price: 2800, production_time_sec: 14400, building_type: "assembly", unit_label: "Rack", description: "Hochleistungs-Rechenknoten für Datenzentren." },
  { slug: "ev_ecu", name: "E-Auto-Steuergerät", category: "end_product", base_npc_price: 1250, production_time_sec: 9000, building_type: "assembly", unit_label: "Stk", description: "Echtzeit-Bordcomputer für Elektrofahrzeuge." },
];

// [outputSlug, outputQty, inputs: [inputSlug, inputQty][]]
const RECIPES: Array<[string, number, Array<[string, number]>]> = [
  ["pure_silicon", 10, [["quartz_sand", 15], ["power", 20]]],
  ["copper_wire", 10, [["copper_ore", 12], ["power", 12]]],
  ["plastics", 10, [["crude_oil", 10], ["power", 14]]],
  ["lithium_cells", 8, [["lithium", 10], ["plastics", 4], ["power", 18]]],

  ["microchip", 5, [["pure_silicon", 6], ["copper_wire", 4], ["power", 25]]],
  ["display", 5, [["pure_silicon", 5], ["rare_earths", 3], ["power", 20]]],
  ["battery", 5, [["lithium_cells", 6], ["plastics", 4], ["power", 15]]],
  ["mainboard", 4, [["microchip", 4], ["copper_wire", 6], ["rare_earths", 2], ["power", 30]]],
  ["casing", 6, [["plastics", 8], ["copper_ore", 4], ["power", 10]]],

  ["budget_phone", 4, [["microchip", 4], ["display", 4], ["battery", 4], ["casing", 4], ["power", 20]]],
  ["flagship_phone", 3, [["mainboard", 3], ["display", 3], ["battery", 3], ["casing", 3], ["rare_earths", 2], ["power", 28]]],
  ["gaming_laptop", 2, [["mainboard", 2], ["microchip", 2], ["display", 2], ["battery", 4], ["casing", 2], ["power", 35]]],
  ["ai_server", 2, [["mainboard", 4], ["microchip", 6], ["copper_wire", 8], ["power", 50]]],
  ["ev_ecu", 3, [["mainboard", 3], ["microchip", 3], ["plastics", 6], ["rare_earths", 3], ["power", 25]]],
];

export function seedDatabase(db: Database.Database) {
  const itemCount = db.prepare("SELECT COUNT(*) as c FROM items").get() as { c: number };
  if (itemCount.c > 0) return;

  const now = Math.floor(Date.now() / 1000);

  const insertItem = db.prepare(`
    INSERT INTO items (slug, name, category, base_npc_price, production_time_sec, building_type, unit_label, description)
    VALUES (@slug, @name, @category, @base_npc_price, @production_time_sec, @building_type, @unit_label, @description)
  `);

  const slugToId: Record<string, number> = {};
  for (const item of ITEMS) {
    const res = insertItem.run(item);
    slugToId[item.slug] = Number(res.lastInsertRowid);
  }

  const insertRecipe = db.prepare(`
    INSERT INTO recipes (output_item_id, output_quantity, input_item_id, input_quantity)
    VALUES (?, ?, ?, ?)
  `);
  for (const [outSlug, outQty, inputs] of RECIPES) {
    const outId = slugToId[outSlug];
    for (const [inSlug, inQty] of inputs) {
      insertRecipe.run(outId, outQty, slugToId[inSlug], inQty);
    }
  }

  // Game State
  const insertState = db.prepare("INSERT INTO game_state (key, value) VALUES (?, ?)");
  insertState.run("time_offset_sec", "0");
  insertState.run("speed_mode", "fast"); // 'fast' | 'realtime'
  insertState.run("active_event_slug", "ai_hype");
  insertState.run("event_started_at", String(now));

  // Demo User (ceo / tycoon123)
  const insertUser = db.prepare(`
    INSERT INTO users (username, password_hash, company_name, cash, max_slots, is_bot, bot_specialty, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const ceoRes = insertUser.run("ceo", hashPassword("tycoon123"), "Helios Tech AG", 85000, 6, 0, null, now);
  const ceoId = Number(ceoRes.lastInsertRowid);

  // Give demo user 3 starter buildings
  const insertBuilding = db.prepare(`
    INSERT INTO buildings (user_id, building_type, name, level, slot_index, upgrades_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertBuilding.run(ceoId, "power_plant", "Kraftwerk #1", 1, 0, "{}");
  insertBuilding.run(ceoId, "mine", "Rohstoff-Mine #1", 1, 1, "{}");
  insertBuilding.run(ceoId, "chip_fab", "Chip-Fabrik #1", 1, 2, "{}");

  // Starter inventory for demo user
  const insertInv = db.prepare(`
    INSERT INTO inventory (user_id, item_id, quality, quantity)
    VALUES (?, ?, ?, ?)
  `);
  insertInv.run(ceoId, slugToId["power"], 1, 150);
  insertInv.run(ceoId, slugToId["quartz_sand"], 1, 60);
  insertInv.run(ceoId, slugToId["pure_silicon"], 1, 24);
  insertInv.run(ceoId, slugToId["copper_wire"], 1, 20);
  insertInv.run(ceoId, slugToId["budget_phone"], 1, 10);

  db.prepare(`
    INSERT INTO transactions (user_id, type, amount, description, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(ceoId, "seed", 85000, "Startkapital der Helios Tech AG", now);

  // 4 AI Bots
  const bots: Array<{ username: string; company: string; cash: number; specialty: string }> = [
    { username: "bot_mining", company: "Nordic Mining Corp", cash: 500000, specialty: "raw" },
    { username: "bot_chem", company: "Rhein Chemie AG", cash: 600000, specialty: "intermediate" },
    { username: "bot_apex", company: "Apex Microelectronics", cash: 800000, specialty: "component" },
    { username: "bot_retail", company: "MegaRetail Global", cash: 1200000, specialty: "end_product" },
  ];

  const botIds: Record<string, number> = {};
  for (const b of bots) {
    const r = insertUser.run(b.username, hashPassword("bot-secret-locked"), b.company, b.cash, 12, 1, b.specialty, now);
    botIds[b.username] = Number(r.lastInsertRowid);
  }

  // Initial B2B Market Orders from Bots
  const insertOrder = db.prepare(`
    INSERT INTO market_orders (user_id, order_type, item_id, quality, quantity_remaining, price_per_unit, escrow_cash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Nordic Mining sells raw materials
  insertOrder.run(botIds["bot_mining"], "sell", slugToId["power"], 1, 800, 2.4, 0, now);
  insertOrder.run(botIds["bot_mining"], "sell", slugToId["quartz_sand"], 1, 300, 7.8, 0, now);
  insertOrder.run(botIds["bot_mining"], "sell", slugToId["copper_ore"], 1, 250, 11.5, 0, now);
  insertOrder.run(botIds["bot_mining"], "sell", slugToId["lithium"], 1, 160, 21.0, 0, now);
  insertOrder.run(botIds["bot_mining"], "sell", slugToId["rare_earths"], 1, 100, 44.0, 0, now);
  insertOrder.run(botIds["bot_mining"], "sell", slugToId["crude_oil"], 1, 200, 17.5, 0, now);

  // Rhein Chemie sells intermediates
  insertOrder.run(botIds["bot_chem"], "sell", slugToId["pure_silicon"], 1, 150, 33.0, 0, now);
  insertOrder.run(botIds["bot_chem"], "sell", slugToId["copper_wire"], 1, 180, 27.0, 0, now);
  insertOrder.run(botIds["bot_chem"], "sell", slugToId["plastics"], 1, 140, 31.0, 0, now);
  insertOrder.run(botIds["bot_chem"], "sell", slugToId["lithium_cells"], 1, 90, 66.0, 0, now);

  // Apex sells components
  insertOrder.run(botIds["bot_apex"], "sell", slugToId["microchip"], 1, 80, 118.0, 0, now);
  insertOrder.run(botIds["bot_apex"], "sell", slugToId["display"], 1, 80, 108.0, 0, now);
  insertOrder.run(botIds["bot_apex"], "sell", slugToId["battery"], 1, 80, 132.0, 0, now);
  insertOrder.run(botIds["bot_apex"], "sell", slugToId["casing"], 1, 120, 62.0, 0, now);

  // MegaRetail places Buy Orders for end products
  insertOrder.run(botIds["bot_retail"], "buy", slugToId["budget_phone"], 1, 40, 475.0, 40 * 475, now);
  insertOrder.run(botIds["bot_retail"], "buy", slugToId["flagship_phone"], 1, 25, 1020.0, 25 * 1020, now);
  insertOrder.run(botIds["bot_retail"], "buy", slugToId["ai_server"], 1, 15, 2950.0, 15 * 2950, now);

  // Initial NPC Contracts (Item-Sinks)
  const insertContract = db.prepare(`
    INSERT INTO npc_contracts (title, client_name, item_id, min_quality, quantity_required, reward_total, expires_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
  `);
  insertContract.run("Rechenzentrum Ausbau Phase I", "EuroCloud Datacenters", slugToId["ai_server"], 1, 10, 36000, now + 86400 * 2);
  insertContract.run("Behörden-Smartphones", "Bundesamt für Digitales", slugToId["budget_phone"], 1, 25, 15500, now + 86400 * 2);
  insertContract.run("E-Flotte Steuermodule", "Bavaria Motors AG", slugToId["ev_ecu"], 2, 15, 29000, now + 86400 * 3);
  insertContract.run("E-Sports Turnier-Ausstattung", "ESL Arena Berlin", slugToId["gaming_laptop"], 1, 12, 24500, now + 86400 * 2);
}
