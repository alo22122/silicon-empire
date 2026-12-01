import type { DbClient } from "./db";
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
  // Tier 1: Energy, Mining & Agriculture
  { slug: "power", name: "Electricity", category: "raw", base_npc_price: 2.5, production_time_sec: 600, building_type: "power_plant", unit_label: "kWh", description: "Industrial power for all production lines." },
  { slug: "iron_ore", name: "Iron Ore", category: "raw", base_npc_price: 9, production_time_sec: 720, building_type: "mine", unit_label: "t", description: "Raw ore for steel plates and heavy machinery." },
  { slug: "copper_ore", name: "Copper Ore", category: "raw", base_npc_price: 12, production_time_sec: 840, building_type: "mine", unit_label: "t", description: "Ore for wiring, motors, and electronics." },
  { slug: "coal", name: "Coal & Carbon", category: "raw", base_npc_price: 10, production_time_sec: 720, building_type: "mine", unit_label: "t", description: "Carbon feedstock for steel smelting and carbon fiber." },
  { slug: "quartz_sand", name: "Quartz Sand", category: "raw", base_npc_price: 8, production_time_sec: 720, building_type: "mine", unit_label: "t", description: "High-purity sand for silicon wafers." },
  { slug: "lithium", name: "Lithium", category: "raw", base_npc_price: 22, production_time_sec: 960, building_type: "mine", unit_label: "kg", description: "Light metal for modern battery storage." },
  { slug: "rare_earths", name: "Rare Earths", category: "raw", base_npc_price: 45, production_time_sec: 1200, building_type: "mine", unit_label: "kg", description: "Essential for OLEDs, CPUs, and EV motors." },
  { slug: "crude_oil", name: "Crude Oil", category: "raw", base_npc_price: 18, production_time_sec: 840, building_type: "oil_rig", unit_label: "bbl", description: "Feedstock for plastics and packaging." },
  { slug: "wheat", name: "Wheat & Grain", category: "raw", base_npc_price: 6, production_time_sec: 600, building_type: "farm", unit_label: "t", description: "Harvested grain for flour and bakeries." },
  { slug: "oranges", name: "Fresh Oranges", category: "raw", base_npc_price: 7.5, production_time_sec: 660, building_type: "farm", unit_label: "kg", description: "Sun-ripened citrus for fresh juices." },
  { slug: "cocoa_sugar", name: "Sugar & Cocoa", category: "raw", base_npc_price: 14, production_time_sec: 780, building_type: "farm", unit_label: "kg", description: "Sweet ingredients for confectionery." },
  { slug: "coffee_beans", name: "Coffee Beans", category: "raw", base_npc_price: 16, production_time_sec: 780, building_type: "farm", unit_label: "kg", description: "Raw Arabica beans for roasting." },
  { slug: "raw_milk", name: "Raw Milk", category: "raw", base_npc_price: 9, production_time_sec: 660, building_type: "dairy_ranch", unit_label: "L", description: "Fresh dairy milk from pastures." },

  // Tier 2: Metals, Chemicals, Refining & Food Processing
  { slug: "steel_plates", name: "Steel Plates", category: "intermediate", base_npc_price: 36, production_time_sec: 1200, building_type: "metal_foundry", unit_label: "sheets", description: "Structural steel for factories, stores, and motors." },
  { slug: "aluminum_sheets", name: "Aluminum Sheets", category: "intermediate", base_npc_price: 42, production_time_sec: 1320, building_type: "metal_foundry", unit_label: "sheets", description: "Lightweight alloy for casings and cans." },
  { slug: "carbon_fiber", name: "Carbon Fiber", category: "intermediate", base_npc_price: 75, production_time_sec: 1620, building_type: "chemical_plant", unit_label: "rolls", description: "Ultra-lightweight composite for drones and laptops." },
  { slug: "pure_silicon", name: "Pure Silicon", category: "intermediate", base_npc_price: 34, production_time_sec: 1500, building_type: "refinery", unit_label: "wafers", description: "Polysilicon for chips and displays." },
  { slug: "copper_wire", name: "Copper Wire", category: "intermediate", base_npc_price: 28, production_time_sec: 1320, building_type: "refinery", unit_label: "spools", description: "Conductive wiring for motors and PCBs." },
  { slug: "plastics", name: "Plastics", category: "intermediate", base_npc_price: 32, production_time_sec: 1440, building_type: "chemical_plant", unit_label: "kg", description: "Industrial polymers for bottles and casings." },
  { slug: "lithium_cells", name: "Lithium Cells", category: "intermediate", base_npc_price: 68, production_time_sec: 1800, building_type: "chemical_plant", unit_label: "cells", description: "Precursor for high-capacity battery packs." },
  { slug: "flour", name: "Flour & Yeast", category: "intermediate", base_npc_price: 18, production_time_sec: 780, building_type: "food_plant", unit_label: "bags", description: "Milled baking flour for artisan breads." },
  { slug: "roasted_coffee", name: "Roasted Coffee", category: "intermediate", base_npc_price: 38, production_time_sec: 900, building_type: "food_plant", unit_label: "kg", description: "Aromatic roasted coffee for espresso cans." },
  { slug: "orange_juice", name: "Orange Juice", category: "end_product", base_npc_price: 28, production_time_sec: 900, building_type: "bottlery", unit_label: "btl", description: "Freshly squeezed juice sold in Supermarkets." },
  { slug: "pasteurized_milk", name: "Pasteurized Milk", category: "end_product", base_npc_price: 24, production_time_sec: 840, building_type: "bottlery", unit_label: "btl", description: "Bottled daily milk for Supermarkets & Cafes." },

  // Tier 3: Components & Culinary
  { slug: "industrial_motors", name: "Industrial Motors", category: "component", base_npc_price: 165, production_time_sec: 2100, building_type: "metal_foundry", unit_label: "units", description: "High-torque electric motors for EVs and robotics." },
  { slug: "precision_robotics", name: "Precision Robotics", category: "component", base_npc_price: 340, production_time_sec: 2700, building_type: "metal_foundry", unit_label: "units", description: "Actuators and robotic arms for drones and automation." },
  { slug: "microchip", name: "Microchips (CPU)", category: "component", base_npc_price: 120, production_time_sec: 2700, building_type: "chip_fab", unit_label: "pcs", description: "Nanometer-scale processing cores." },
  { slug: "gpu_chip", name: "GPU Accelerators", category: "component", base_npc_price: 290, production_time_sec: 3400, building_type: "chip_fab", unit_label: "pcs", description: "Parallel AI & graphics compute chips." },
  { slug: "display", name: "OLED Displays", category: "component", base_npc_price: 110, production_time_sec: 2400, building_type: "component_plant", unit_label: "pcs", description: "High-resolution OLED panels." },
  { slug: "battery", name: "Battery Packs", category: "component", base_npc_price: 135, production_time_sec: 2400, building_type: "component_plant", unit_label: "pcs", description: "Compact fast-charging battery modules." },
  { slug: "mainboard", name: "Mainboards", category: "component", base_npc_price: 240, production_time_sec: 3300, building_type: "chip_fab", unit_label: "pcs", description: "Multi-layer motherboards with integrated CPU." },
  { slug: "casing", name: "Precision Casings", category: "component", base_npc_price: 65, production_time_sec: 2100, building_type: "component_plant", unit_label: "pcs", description: "CNC-milled aluminum-polymer enclosures." },
  { slug: "artisan_bread", name: "Artisan Bread", category: "end_product", base_npc_price: 34, production_time_sec: 1080, building_type: "food_plant", unit_label: "loaves", description: "Freshly baked sourdough bread from Flour & Yeast." },
  { slug: "gourmet_chocolate", name: "Gourmet Chocolate", category: "end_product", base_npc_price: 48, production_time_sec: 1500, building_type: "food_plant", unit_label: "bars", description: "Premium milk chocolate bars for Supermarkets." },
  { slug: "aged_cheese", name: "Aged Cheese", category: "end_product", base_npc_price: 54, production_time_sec: 1620, building_type: "food_plant", unit_label: "wheels", description: "Artisan aged cheese crafted from Pasteurized Milk." },
  { slug: "espresso_cans", name: "Iced Espresso Cans", category: "end_product", base_npc_price: 44, production_time_sec: 1200, building_type: "bottlery", unit_label: "cans", description: "Ready-to-drink canned espresso in aluminum cans." },

  // Tier 4: Complex End Products
  { slug: "organic_meal_kit", name: "Organic Meal Kits", category: "end_product", base_npc_price: 95, production_time_sec: 1800, building_type: "food_plant", unit_label: "boxes", description: "Complete fresh meal boxes for busy consumers." },
  { slug: "luxury_hamper", name: "Luxury Gift Hampers", category: "end_product", base_npc_price: 185, production_time_sec: 2400, building_type: "food_plant", unit_label: "boxes", description: "Gourmet hamper with chocolate, aged cheese & espresso." },
  { slug: "budget_phone", name: "Budget Smartphone", category: "end_product", base_npc_price: 490, production_time_sec: 4500, building_type: "assembly", unit_label: "pcs", description: "Mass-market smartphone for Electronics Megastores." },
  { slug: "flagship_phone", name: "Flagship Smartphone", category: "end_product", base_npc_price: 1050, production_time_sec: 6000, building_type: "assembly", unit_label: "pcs", description: "Premium device with flagship board and OLED." },
  { slug: "gaming_laptop", name: "Gaming Laptop", category: "end_product", base_npc_price: 1750, production_time_sec: 6600, building_type: "assembly", unit_label: "pcs", description: "Mobile powerhouse with dedicated GPU." },
  { slug: "ai_server", name: "AI Server Rack", category: "end_product", base_npc_price: 3200, production_time_sec: 7200, building_type: "assembly", unit_label: "racks", description: "High-density GPU compute cluster for datacenters." },
  { slug: "ev_ecu", name: "EV Control Unit", category: "end_product", base_npc_price: 1350, production_time_sec: 5400, building_type: "assembly", unit_label: "pcs", description: "Real-time powertrain computer & motor controller." },
  { slug: "auto_drone", name: "Autonomous Drone", category: "end_product", base_npc_price: 2200, production_time_sec: 6000, building_type: "assembly", unit_label: "units", description: "Carbon-fiber autonomous delivery & survey drone." },
];

const RECIPES: Array<[string, number, Array<[string, number]>]> = [
  ["steel_plates", 10, [["iron_ore", 15], ["coal", 5], ["power", 20]]],
  ["aluminum_sheets", 10, [["iron_ore", 10], ["copper_ore", 6], ["power", 22]]],
  ["carbon_fiber", 8, [["coal", 12], ["plastics", 6], ["power", 25]]],
  ["pure_silicon", 10, [["quartz_sand", 15], ["power", 20]]],
  ["copper_wire", 10, [["copper_ore", 12], ["power", 12]]],
  ["plastics", 10, [["crude_oil", 10], ["power", 14]]],
  ["lithium_cells", 8, [["lithium", 10], ["plastics", 4], ["power", 18]]],
  ["flour", 14, [["wheat", 16], ["power", 10]]],
  ["roasted_coffee", 10, [["coffee_beans", 14], ["power", 12]]],
  ["orange_juice", 12, [["oranges", 18], ["plastics", 4], ["power", 10]]],
  ["pasteurized_milk", 12, [["raw_milk", 16], ["plastics", 4], ["power", 10]]],

  ["industrial_motors", 4, [["steel_plates", 6], ["copper_wire", 8], ["rare_earths", 2], ["power", 25]]],
  ["precision_robotics", 3, [["industrial_motors", 3], ["steel_plates", 4], ["microchip", 2], ["power", 30]]],
  ["microchip", 5, [["pure_silicon", 6], ["copper_wire", 4], ["power", 25]]],
  ["gpu_chip", 3, [["microchip", 4], ["pure_silicon", 4], ["rare_earths", 2], ["power", 35]]],
  ["display", 5, [["pure_silicon", 5], ["rare_earths", 3], ["power", 20]]],
  ["battery", 5, [["lithium_cells", 6], ["plastics", 4], ["power", 15]]],
  ["mainboard", 4, [["microchip", 4], ["copper_wire", 6], ["rare_earths", 2], ["power", 30]]],
  ["casing", 6, [["aluminum_sheets", 6], ["plastics", 4], ["power", 12]]],
  ["artisan_bread", 12, [["flour", 10], ["power", 14]]],
  ["gourmet_chocolate", 10, [["cocoa_sugar", 10], ["pasteurized_milk", 4], ["plastics", 2], ["power", 14]]],
  ["aged_cheese", 8, [["pasteurized_milk", 10], ["power", 16]]],
  ["espresso_cans", 12, [["roasted_coffee", 6], ["aluminum_sheets", 4], ["power", 12]]],

  ["organic_meal_kit", 8, [["artisan_bread", 4], ["orange_juice", 4], ["aged_cheese", 2], ["plastics", 4], ["power", 15]]],
  ["luxury_hamper", 4, [["gourmet_chocolate", 4], ["aged_cheese", 4], ["espresso_cans", 4], ["power", 18]]],
  ["budget_phone", 4, [["microchip", 4], ["display", 4], ["battery", 4], ["casing", 4], ["power", 20]]],
  ["flagship_phone", 3, [["mainboard", 3], ["display", 3], ["battery", 3], ["casing", 3], ["rare_earths", 2], ["power", 28]]],
  ["gaming_laptop", 2, [["mainboard", 2], ["gpu_chip", 2], ["display", 2], ["battery", 4], ["carbon_fiber", 2], ["power", 35]]],
  ["ai_server", 2, [["mainboard", 4], ["gpu_chip", 4], ["microchip", 4], ["copper_wire", 8], ["power", 50]]],
  ["ev_ecu", 3, [["mainboard", 3], ["industrial_motors", 2], ["steel_plates", 4], ["power", 30]]],
  ["auto_drone", 2, [["precision_robotics", 2], ["gpu_chip", 1], ["battery", 2], ["carbon_fiber", 4], ["power", 32]]],
];

export function seedDatabase(db: DbClient) {
  const now = Math.floor(Date.now() / 1000);

  // Always ensure the permanent Admin account exists
  const adminExists = db.prepare("SELECT id FROM users WHERE username = 'admin'").get();
  if (!adminExists) {
    db.prepare(`
      INSERT INTO users (username, password_hash, company_name, cash, max_slots, is_bot, bot_specialty, created_at)
      VALUES ('admin', ?, 'Oligarchia Admin HQ', 500000, 12, 0, 'tech', ?)
    `).run(hashPassword("admin"), now);
  }

  const itemCount = db.prepare("SELECT COUNT(*) as c FROM items").get() as { c: number };
  if (itemCount.c > 0) return;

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
  insertState.run("speed_mode", "realtime");
  insertState.run("active_event_slug", "ai_hype");
  insertState.run("event_started_at", String(now));
  insertState.run("last_bot_tick", String(now));

  const insertUser = db.prepare(`
    INSERT INTO users (username, password_hash, company_name, cash, max_slots, is_bot, bot_specialty, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const bots: Array<{ username: string; company: string; cash: number; specialty: string }> = [
    { username: "bot_mining", company: "Nordic Mining & Metals", cash: 600000, specialty: "raw" },
    { username: "bot_agri", company: "GreenValley AgriCorp", cash: 450000, specialty: "raw" },
    { username: "bot_chem", company: "Rhein Chemie & Silicon", cash: 650000, specialty: "intermediate" },
    { username: "bot_apex", company: "Apex Microelectronics", cash: 850000, specialty: "component" },
    { username: "bot_retail", company: "MetroMart & MegaTech", cash: 1500000, specialty: "end_product" },
  ];

  const botIds: Record<string, number> = {};
  for (const b of bots) {
    const r = insertUser.run(b.username, hashPassword("bot-secret-locked"), b.company, b.cash, 12, 1, b.specialty, now);
    botIds[b.username] = Number(r.lastInsertRowid);
  }

  const insertOrder = db.prepare(`
    INSERT INTO market_orders (user_id, order_type, item_id, quality, quantity_remaining, price_per_unit, escrow_cash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const slug of ["power", "iron_ore", "copper_ore", "coal", "quartz_sand", "lithium", "rare_earths", "crude_oil"]) {
    const it = ITEMS.find((x) => x.slug === slug)!;
    insertOrder.run(botIds["bot_mining"], "sell", slugToId[slug], 1, 300, Number((it.base_npc_price * 0.96).toFixed(2)), 0, now);
  }
  for (const slug of ["wheat", "oranges", "cocoa_sugar", "coffee_beans", "raw_milk"]) {
    const it = ITEMS.find((x) => x.slug === slug)!;
    insertOrder.run(botIds["bot_agri"], "sell", slugToId[slug], 1, 250, Number((it.base_npc_price * 0.96).toFixed(2)), 0, now);
  }
  for (const slug of ["steel_plates", "aluminum_sheets", "carbon_fiber", "pure_silicon", "copper_wire", "plastics", "lithium_cells", "flour"]) {
    const it = ITEMS.find((x) => x.slug === slug)!;
    insertOrder.run(botIds["bot_chem"], "sell", slugToId[slug], 1, 140, Number((it.base_npc_price * 0.97).toFixed(2)), 0, now);
  }
  for (const slug of ["industrial_motors", "microchip", "gpu_chip", "display", "battery", "casing"]) {
    const it = ITEMS.find((x) => x.slug === slug)!;
    insertOrder.run(botIds["bot_apex"], "sell", slugToId[slug], 1, 80, Number((it.base_npc_price * 0.98).toFixed(2)), 0, now);
  }
  for (const slug of ["orange_juice", "artisan_bread", "budget_phone", "ai_server"]) {
    const it = ITEMS.find((x) => x.slug === slug)!;
    const qty = slug === "ai_server" ? 15 : 40;
    const price = Number((it.base_npc_price * 0.96).toFixed(2));
    insertOrder.run(botIds["bot_retail"], "buy", slugToId[slug], 1, qty, price, qty * price, now);
  }

  const insertContract = db.prepare(`
    INSERT INTO npc_contracts (title, client_name, item_id, min_quality, quantity_required, reward_total, expires_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
  `);
  insertContract.run("Datacenter Expansion Phase I", "EuroCloud Datacenters", slugToId["ai_server"], 1, 10, 42000, now + 86400 * 2);
  insertContract.run("School Cafeteria Juice Supply", "Metro School District", slugToId["orange_juice"], 1, 60, 2200, now + 86400 * 2);
  insertContract.run("EV Fleet Powertrain Order", "Bavaria Motors AG", slugToId["ev_ecu"], 2, 15, 31000, now + 86400 * 3);
  insertContract.run("Corporate Holiday Gift Hampers", "Zurich Global Bank", slugToId["luxury_hamper"], 1, 30, 7200, now + 86400 * 2);

  // Seed initial welcome chat message
  db.prepare("INSERT INTO chat_messages (user_id, channel, message, created_at) VALUES (?, 'global', ?, ?)").run(
    botIds["bot_retail"],
    "Welcome to Oligarchia! Looking for Orange Juice, Artisan Bread, and Smartphones on the B2B Exchange.",
    now
  );
}
