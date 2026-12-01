export type ItemCategory = "raw" | "intermediate" | "component" | "end_product";
export type SectorType = "energy_metals" | "food_agri" | "tech" | "retail";

export type BuildingType =
  | "power_plant"
  | "gas_oil_plant"
  | "solar_array"
  | "mine"
  | "oil_rig"
  | "metal_foundry"
  | "farm"
  | "dairy_ranch"
  | "bottlery"
  | "food_plant"
  | "refinery"
  | "chemical_plant"
  | "chip_fab"
  | "component_plant"
  | "assembly"
  | "tech_store"
  | "supermarket";

export interface UpgradeDef {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  effectType: "speed" | "output" | "efficiency" | "retail_rate" | "retail_price_tol" | "retail_quality_margin";
  effectPerLevel: number;
}

export interface BuildingDef {
  type: BuildingType;
  name: string;
  sector: SectorType;
  tier: string;
  buildCost: number;
  buildMaterials: Array<{ itemSlug: string; qty: number }>;
  requiredTechSlug?: string;
  description: string;
  upgrades: UpgradeDef[];
}

export const NPC_WHOLESALE_MULTIPLIER = 1.75;

export const BUILDING_DEFS: Record<BuildingType, BuildingDef> = {
  // --- ENERGY & HEAVY METALS ---
  power_plant: {
    type: "power_plant",
    name: "Coal Power Plant",
    sector: "energy_metals",
    tier: "Tier 1 · Always-Active Power",
    buildCost: 12000,
    buildMaterials: [{ itemSlug: "copper_ore", qty: 10 }, { itemSlug: "quartz_sand", qty: 10 }],
    description: "Always-active power plant. Automatically burns Coal & Carbon to generate Electricity continuously.",
    upgrades: [
      { id: "turbine_boost", name: "High-Pressure Turbines", description: "+15% speed per level", maxLevel: 3, baseCost: 8000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "grid_storage", name: "Grid Buffer Storage", description: "+12% output per level", maxLevel: 3, baseCost: 10000, effectType: "output", effectPerLevel: 0.12 },
      { id: "smart_dispatch", name: "AI Load Balancing", description: "-10% fuel usage per level", maxLevel: 3, baseCost: 9000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  gas_oil_plant: {
    type: "gas_oil_plant",
    name: "Oil Turbine Plant",
    sector: "energy_metals",
    tier: "Tier 2 · Always-Active Power",
    buildCost: 22000,
    buildMaterials: [{ itemSlug: "steel_plates", qty: 10 }, { itemSlug: "copper_wire", qty: 10 }],
    description: "High-capacity turbine station. Continuously burns Crude Oil to generate heavy industrial Electricity.",
    upgrades: [
      { id: "ccgt", name: "Combined-Cycle Turbine", description: "+15% speed per level", maxLevel: 3, baseCost: 13000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "hv_transformer", name: "HV Step-Up Grid", description: "+15% output per level", maxLevel: 3, baseCost: 14500, effectType: "output", effectPerLevel: 0.15 },
      { id: "lean_burn", name: "Lean-Burn Injection", description: "-10% oil usage per level", maxLevel: 3, baseCost: 12000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  solar_array: {
    type: "solar_array",
    name: "Solar & Battery Park",
    sector: "energy_metals",
    tier: "Tier 3 · Clean Passive Power",
    buildCost: 36000,
    buildMaterials: [{ itemSlug: "pure_silicon", qty: 12 }, { itemSlug: "aluminum_sheets", qty: 10 }],
    description: "Zero-fuel renewable power park. Generates clean Electricity 24/7 with zero ongoing fuel costs.",
    upgrades: [
      { id: "sun_tracker", name: "Dual-Axis Sun Trackers", description: "+15% output per level", maxLevel: 3, baseCost: 18000, effectType: "output", effectPerLevel: 0.15 },
      { id: "mppt_inverter", name: "MPPT Smart Inverters", description: "+15% speed per level", maxLevel: 3, baseCost: 16000, effectType: "speed", effectPerLevel: 0.15 },
    ],
  },
  mine: {
    type: "mine",
    name: "Ore & Mineral Mine",
    sector: "energy_metals",
    tier: "Tier 1 · Mining",
    buildCost: 14000,
    buildMaterials: [{ itemSlug: "power", qty: 20 }, { itemSlug: "copper_ore", qty: 5 }],
    description: "Extracts Iron Ore, Copper Ore, Quartz Sand, Lithium, and Rare Earths.",
    upgrades: [
      { id: "deep_drill", name: "Deep Core Drill", description: "+14% speed per level", maxLevel: 3, baseCost: 9500, effectType: "speed", effectPerLevel: 0.14 },
      { id: "ore_sorter", name: "Laser Ore Sorter", description: "+10% output per level", maxLevel: 3, baseCost: 11000, effectType: "output", effectPerLevel: 0.10 },
      { id: "solar_microgrid", name: "Solar Microgrid", description: "-10% power usage per level", maxLevel: 3, baseCost: 8500, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  oil_rig: {
    type: "oil_rig",
    name: "Oil Rig",
    sector: "energy_metals",
    tier: "Tier 1 · Extraction",
    buildCost: 15000,
    buildMaterials: [{ itemSlug: "power", qty: 25 }, { itemSlug: "iron_ore", qty: 10 }],
    description: "Extracts Crude Oil for plastics, packaging, and chemicals.",
    upgrades: [
      { id: "rotary_pump", name: "High-Flow Pump", description: "+15% speed per level", maxLevel: 3, baseCost: 10000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "pressure_inj", name: "Pressure Injection", description: "+12% output per level", maxLevel: 3, baseCost: 12000, effectType: "output", effectPerLevel: 0.12 },
      { id: "vapor_recovery", name: "Vapor Recovery", description: "-10% input usage per level", maxLevel: 3, baseCost: 9000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  metal_foundry: {
    type: "metal_foundry",
    name: "Steel & Metal Foundry",
    sector: "energy_metals",
    tier: "Tier 2–3 · Metallurgy",
    buildCost: 24000,
    buildMaterials: [{ itemSlug: "iron_ore", qty: 20 }, { itemSlug: "copper_ore", qty: 10 }, { itemSlug: "power", qty: 30 }],
    description: "Smelts Steel Plates, Aluminum Sheets, and Industrial Motors.",
    upgrades: [
      { id: "arc_furnace", name: "Electric Arc Furnace", description: "+15% smelting speed per level", maxLevel: 3, baseCost: 15000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "rolling_mill", name: "Precision Rolling Mill", description: "+12% sheet output per level", maxLevel: 3, baseCost: 16500, effectType: "output", effectPerLevel: 0.12 },
      { id: "slag_recycle", name: "Slag Recycling", description: "-10% ore usage per level", maxLevel: 3, baseCost: 14000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },

  // --- AGRICULTURE, FOOD & BEVERAGES ---
  farm: {
    type: "farm",
    name: "Arable Farm & Orchard",
    sector: "food_agri",
    tier: "Tier 1 · Agriculture",
    buildCost: 11000,
    buildMaterials: [{ itemSlug: "power", qty: 15 }, { itemSlug: "iron_ore", qty: 5 }],
    description: "Grows Wheat, Fresh Oranges, and Sugar & Cocoa crops.",
    upgrades: [
      { id: "drip_irrig", name: "Smart Drip Irrigation", description: "+15% harvest speed per level", maxLevel: 3, baseCost: 7500, effectType: "speed", effectPerLevel: 0.15 },
      { id: "greenhouse", name: "Hydroponic Greenhouses", description: "+12% crop yield per level", maxLevel: 3, baseCost: 9000, effectType: "output", effectPerLevel: 0.12 },
      { id: "bio_fertilizer", name: "Bio-Fertilizer Loop", description: "-10% power/water per level", maxLevel: 3, baseCost: 7000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  dairy_ranch: {
    type: "dairy_ranch",
    name: "Dairy & Livestock Ranch",
    sector: "food_agri",
    tier: "Tier 1 · Agriculture",
    buildCost: 13500,
    buildMaterials: [{ itemSlug: "power", qty: 15 }, { itemSlug: "steel_plates", qty: 5 }],
    description: "Produces fresh Raw Milk for dairies and confectioneries.",
    upgrades: [
      { id: "auto_milker", name: "Robotic Milking Parlors", description: "+15% speed per level", maxLevel: 3, baseCost: 8500, effectType: "speed", effectPerLevel: 0.15 },
      { id: "pasture_opt", name: "Organic Feed Optimization", description: "+12% milk output per level", maxLevel: 3, baseCost: 10000, effectType: "output", effectPerLevel: 0.12 },
      { id: "biogas", name: "Biogas Digester", description: "-12% power usage per level", maxLevel: 3, baseCost: 8000, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  bottlery: {
    type: "bottlery",
    name: "Beverage & Juice Bottlery",
    sector: "food_agri",
    tier: "Tier 2–4 · Beverages",
    buildCost: 21000,
    buildMaterials: [{ itemSlug: "plastics", qty: 15 }, { itemSlug: "aluminum_sheets", qty: 10 }, { itemSlug: "power", qty: 25 }],
    description: "Produces bottled Orange Juice and Pasteurized Milk.",
    upgrades: [
      { id: "high_speed_fill", name: "High-Speed Bottling Line", description: "+16% bottling speed per level", maxLevel: 3, baseCost: 13000, effectType: "speed", effectPerLevel: 0.16 },
      { id: "cold_press", name: "Cold-Press Extraction", description: "+10% yield per level", maxLevel: 3, baseCost: 14500, effectType: "output", effectPerLevel: 0.10 },
      { id: "eco_pack", name: "Lightweight Packaging", description: "-12% plastic/aluminum per level", maxLevel: 3, baseCost: 12000, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  food_plant: {
    type: "food_plant",
    name: "Food Processing Plant",
    sector: "food_agri",
    tier: "Tier 2–4 · Food",
    buildCost: 25000,
    buildMaterials: [{ itemSlug: "steel_plates", qty: 15 }, { itemSlug: "plastics", qty: 10 }, { itemSlug: "power", qty: 30 }],
    description: "Produces Artisan Bread, Gourmet Chocolate, and Organic Meal Kits.",
    upgrades: [
      { id: "convection_ovens", name: "Industrial Convection Lines", description: "+15% speed per level", maxLevel: 3, baseCost: 15000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "quality_silo", name: "Vacuum Packaging", description: "+10% output per level", maxLevel: 3, baseCost: 16500, effectType: "output", effectPerLevel: 0.10 },
      { id: "zero_waste", name: "Zero-Waste Kitchen", description: "-10% ingredient usage per level", maxLevel: 3, baseCost: 13500, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },

  // --- SEMICONDUCTORS & TECH ---
  refinery: {
    type: "refinery",
    name: "Silicon & Copper Refinery",
    sector: "tech",
    tier: "Tier 2 · Refining",
    buildCost: 22000,
    buildMaterials: [{ itemSlug: "quartz_sand", qty: 20 }, { itemSlug: "copper_ore", qty: 15 }, { itemSlug: "power", qty: 30 }],
    description: "Refines Quartz Sand into Pure Silicon and Copper Ore into Copper Wire.",
    upgrades: [
      { id: "czochralski", name: "Czochralski Puller", description: "+14% speed per level", maxLevel: 3, baseCost: 14000, effectType: "speed", effectPerLevel: 0.14 },
      { id: "acid_leach", name: "Ultrapure Purification", description: "+10% yield per level", maxLevel: 3, baseCost: 16000, effectType: "output", effectPerLevel: 0.10 },
      { id: "heat_recovery", name: "Waste Heat Recovery", description: "-12% input usage per level", maxLevel: 3, baseCost: 13000, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  chemical_plant: {
    type: "chemical_plant",
    name: "Chemical Plant",
    sector: "tech",
    tier: "Tier 2 · Chemicals",
    buildCost: 24000,
    buildMaterials: [{ itemSlug: "crude_oil", qty: 20 }, { itemSlug: "copper_wire", qty: 10 }, { itemSlug: "power", qty: 30 }],
    description: "Produces Plastics and high-purity Lithium Cells.",
    upgrades: [
      { id: "catalytic_cracker", name: "Catalytic Cracker", description: "+14% speed per level", maxLevel: 3, baseCost: 15000, effectType: "speed", effectPerLevel: 0.14 },
      { id: "electrolyte_mix", name: "Precision Electrolyte", description: "+10% output per level", maxLevel: 3, baseCost: 17000, effectType: "output", effectPerLevel: 0.10 },
      { id: "closed_loop", name: "Closed-Loop Solvents", description: "-12% input usage per level", maxLevel: 3, baseCost: 14500, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  chip_fab: {
    type: "chip_fab",
    name: "Semiconductor Chip Fab",
    sector: "tech",
    tier: "Tier 3 · Components",
    buildCost: 42000,
    buildMaterials: [{ itemSlug: "pure_silicon", qty: 15 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "steel_plates", qty: 10 }, { itemSlug: "power", qty: 40 }],
    description: "Cleanroom fabrication for Microchips (CPU) and Mainboards.",
    upgrades: [
      { id: "euv_litho", name: "EUV Lithography", description: "+16% fab speed per level", maxLevel: 3, baseCost: 25000, effectType: "speed", effectPerLevel: 0.16 },
      { id: "iso1_cleanroom", name: "ISO-1 Cleanroom", description: "+10% wafer yield per level", maxLevel: 3, baseCost: 28000, effectType: "output", effectPerLevel: 0.10 },
      { id: "wafer_recycle", name: "Silicon Wafer Recycling", description: "-10% silicon usage per level", maxLevel: 3, baseCost: 22000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  component_plant: {
    type: "component_plant",
    name: "Component Plant",
    sector: "tech",
    tier: "Tier 3 · Components",
    buildCost: 34000,
    buildMaterials: [{ itemSlug: "plastics", qty: 15 }, { itemSlug: "aluminum_sheets", qty: 10 }, { itemSlug: "power", qty: 35 }],
    description: "Manufactures OLED Displays, Batteries, and Precision Casings.",
    upgrades: [
      { id: "smt_robotics", name: "SMT Robotics", description: "+15% line speed per level", maxLevel: 3, baseCost: 20000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "laser_cut", name: "CNC Laser Cutting", description: "+10% output per level", maxLevel: 3, baseCost: 22000, effectType: "output", effectPerLevel: 0.10 },
      { id: "zero_defect", name: "AI Quality Inspection", description: "-10% input usage per level", maxLevel: 3, baseCost: 19000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  assembly: {
    type: "assembly",
    name: "Tech Assembly Plant",
    sector: "tech",
    tier: "Tier 4 · Electronics",
    buildCost: 52000,
    buildMaterials: [{ itemSlug: "microchip", qty: 5 }, { itemSlug: "casing", qty: 10 }, { itemSlug: "steel_plates", qty: 10 }, { itemSlug: "power", qty: 40 }],
    description: "Assembles Smartphones, Laptops, AI Servers, and EV Control Units.",
    upgrades: [
      { id: "kuka_line", name: "Automated Line 4.0", description: "+15% speed per level", maxLevel: 3, baseCost: 30000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "modular_jigs", name: "Modular Test Benches", description: "+10% output per level", maxLevel: 3, baseCost: 32000, effectType: "output", effectPerLevel: 0.10 },
      { id: "lean_logistics", name: "Just-in-Time Logistics", description: "-10% component usage per level", maxLevel: 3, baseCost: 26000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },

  // --- RETAIL ---
  tech_store: {
    type: "tech_store",
    name: "Electronics Megastore",
    sector: "retail",
    tier: "Retail · Tech B2C",
    buildCost: 28000,
    buildMaterials: [{ itemSlug: "display", qty: 5 }, { itemSlug: "steel_plates", qty: 10 }, { itemSlug: "power", qty: 25 }],
    description: "Sells Smartphones, Laptops, AI Servers, and EV ECUs to consumers.",
    upgrades: [
      { id: "storefront_mkt", name: "Digital Ad Campaigns", description: "+20% sales speed per level", maxLevel: 3, baseCost: 15000, effectType: "retail_rate", effectPerLevel: 0.20 },
      { id: "online_shop", name: "E-Commerce Portal", description: "+12% price tolerance per level", maxLevel: 3, baseCost: 18000, effectType: "retail_price_tol", effectPerLevel: 0.12 },
      { id: "vip_lounge", name: "VIP Concierge", description: "+10% margin on Q3+ goods per level", maxLevel: 3, baseCost: 20000, effectType: "retail_quality_margin", effectPerLevel: 0.10 },
    ],
  },
  supermarket: {
    type: "supermarket",
    name: "Supermarket & Cafe",
    sector: "retail",
    tier: "Retail · Food & Drinks B2C",
    buildCost: 19000,
    buildMaterials: [{ itemSlug: "steel_plates", qty: 8 }, { itemSlug: "plastics", qty: 12 }, { itemSlug: "power", qty: 20 }],
    description: "Sells Orange Juice, Milk, Artisan Bread, Chocolate, and Meal Kits.",
    upgrades: [
      { id: "fresh_display", name: "Fresh Bakery & Juice Bar", description: "+22% sales speed per level", maxLevel: 3, baseCost: 11000, effectType: "retail_rate", effectPerLevel: 0.22 },
      { id: "loyalty_app", name: "Supermarket Loyalty App", description: "+12% price tolerance per level", maxLevel: 3, baseCost: 13000, effectType: "retail_price_tol", effectPerLevel: 0.12 },
      { id: "organic_brand", name: "Organic Premium Branding", description: "+10% margin on Q3+ food per level", maxLevel: 3, baseCost: 14000, effectType: "retail_quality_margin", effectPerLevel: 0.10 },
    ],
  },
};

export interface TechNodeMeta {
  reqSlug: string | null;
  unlockCost: number;
  unlockDurationSec: number;
  sector: SectorType;
}

export const TECH_TREE_META: Record<string, TechNodeMeta> = {
  // Tier 1 (Base Extraction — only a few unlocked by Specialization, rest can be researched!)
  power: { reqSlug: null, unlockCost: 2500, unlockDurationSec: 45, sector: "energy_metals" },
  iron_ore: { reqSlug: null, unlockCost: 3000, unlockDurationSec: 60, sector: "energy_metals" },
  copper_ore: { reqSlug: null, unlockCost: 3500, unlockDurationSec: 60, sector: "energy_metals" },
  coal: { reqSlug: null, unlockCost: 3000, unlockDurationSec: 60, sector: "energy_metals" },
  quartz_sand: { reqSlug: null, unlockCost: 3000, unlockDurationSec: 60, sector: "tech" },
  lithium: { reqSlug: null, unlockCost: 5000, unlockDurationSec: 90, sector: "tech" },
  rare_earths: { reqSlug: null, unlockCost: 6500, unlockDurationSec: 120, sector: "tech" },
  crude_oil: { reqSlug: null, unlockCost: 4000, unlockDurationSec: 75, sector: "tech" },
  wheat: { reqSlug: null, unlockCost: 2500, unlockDurationSec: 45, sector: "food_agri" },
  oranges: { reqSlug: null, unlockCost: 2500, unlockDurationSec: 45, sector: "food_agri" },
  raw_milk: { reqSlug: null, unlockCost: 3000, unlockDurationSec: 60, sector: "food_agri" },
  cocoa_sugar: { reqSlug: null, unlockCost: 4000, unlockDurationSec: 75, sector: "food_agri" },
  coffee_beans: { reqSlug: null, unlockCost: 4500, unlockDurationSec: 90, sector: "food_agri" },

  // Tier 2
  steel_plates: { reqSlug: "iron_ore", unlockCost: 5500, unlockDurationSec: 120, sector: "energy_metals" },
  aluminum_sheets: { reqSlug: "iron_ore", unlockCost: 6500, unlockDurationSec: 150, sector: "energy_metals" },
  carbon_fiber: { reqSlug: "coal", unlockCost: 9000, unlockDurationSec: 180, sector: "energy_metals" },
  pure_silicon: { reqSlug: "quartz_sand", unlockCost: 6000, unlockDurationSec: 120, sector: "tech" },
  copper_wire: { reqSlug: "copper_ore", unlockCost: 5000, unlockDurationSec: 120, sector: "tech" },
  plastics: { reqSlug: "crude_oil", unlockCost: 6000, unlockDurationSec: 120, sector: "tech" },
  lithium_cells: { reqSlug: "plastics", unlockCost: 8500, unlockDurationSec: 180, sector: "tech" },
  flour: { reqSlug: "wheat", unlockCost: 4000, unlockDurationSec: 90, sector: "food_agri" },
  pasteurized_milk: { reqSlug: "raw_milk", unlockCost: 4500, unlockDurationSec: 90, sector: "food_agri" },
  orange_juice: { reqSlug: "oranges", unlockCost: 4500, unlockDurationSec: 90, sector: "food_agri" },
  roasted_coffee: { reqSlug: "coffee_beans", unlockCost: 5500, unlockDurationSec: 110, sector: "food_agri" },

  // Tier 3
  industrial_motors: { reqSlug: "steel_plates", unlockCost: 14000, unlockDurationSec: 280, sector: "energy_metals" },
  precision_robotics: { reqSlug: "industrial_motors", unlockCost: 22000, unlockDurationSec: 360, sector: "energy_metals" },
  microchip: { reqSlug: "pure_silicon", unlockCost: 15000, unlockDurationSec: 300, sector: "tech" },
  gpu_chip: { reqSlug: "microchip", unlockCost: 26000, unlockDurationSec: 420, sector: "tech" },
  display: { reqSlug: "pure_silicon", unlockCost: 14000, unlockDurationSec: 300, sector: "tech" },
  battery: { reqSlug: "lithium_cells", unlockCost: 14000, unlockDurationSec: 300, sector: "tech" },
  mainboard: { reqSlug: "microchip", unlockCost: 22000, unlockDurationSec: 420, sector: "tech" },
  casing: { reqSlug: "aluminum_sheets", unlockCost: 11000, unlockDurationSec: 240, sector: "tech" },
  artisan_bread: { reqSlug: "flour", unlockCost: 7500, unlockDurationSec: 160, sector: "food_agri" },
  gourmet_chocolate: { reqSlug: "pasteurized_milk", unlockCost: 10000, unlockDurationSec: 220, sector: "food_agri" },
  aged_cheese: { reqSlug: "pasteurized_milk", unlockCost: 11000, unlockDurationSec: 240, sector: "food_agri" },
  espresso_cans: { reqSlug: "roasted_coffee", unlockCost: 9500, unlockDurationSec: 200, sector: "food_agri" },

  // Tier 4
  organic_meal_kit: { reqSlug: "artisan_bread", unlockCost: 18000, unlockDurationSec: 360, sector: "food_agri" },
  luxury_hamper: { reqSlug: "gourmet_chocolate", unlockCost: 24000, unlockDurationSec: 420, sector: "food_agri" },
  budget_phone: { reqSlug: "microchip", unlockCost: 30000, unlockDurationSec: 600, sector: "tech" },
  flagship_phone: { reqSlug: "mainboard", unlockCost: 45000, unlockDurationSec: 780, sector: "tech" },
  gaming_laptop: { reqSlug: "gpu_chip", unlockCost: 50000, unlockDurationSec: 840, sector: "tech" },
  ai_server: { reqSlug: "gpu_chip", unlockCost: 65000, unlockDurationSec: 900, sector: "tech" },
  ev_ecu: { reqSlug: "industrial_motors", unlockCost: 42000, unlockDurationSec: 720, sector: "tech" },
  auto_drone: { reqSlug: "precision_robotics", unlockCost: 58000, unlockDurationSec: 880, sector: "tech" },
};

export type SpecializationId = "agri_food" | "energy_metals" | "tech" | "retail";

export interface SpecializationDef {
  id: SpecializationId;
  name: string;
  tagline: string;
  bonusText: string;
  startingCash: number;
  unlockedSlugs: string[]; // ONLY Tier 1 base techs!
  starterMaterials: Array<{ slug: string; qty: number }>;
}

export const SPECIALIZATIONS: Record<SpecializationId, SpecializationDef> = {
  agri_food: {
    id: "agri_food",
    name: "Agri-Business & Food",
    tagline: "Farms, dairies, juice bottleries & supermarkets",
    bonusText: "+20% Farming & Food speed, -15% Agri build cost",
    startingCash: 90000,
    unlockedSlugs: ["power", "wheat", "oranges", "raw_milk"],
    starterMaterials: [
      { slug: "power", qty: 150 },
      { slug: "iron_ore", qty: 25 },
      { slug: "copper_ore", qty: 20 },
      { slug: "quartz_sand", qty: 20 },
    ],
  },
  energy_metals: {
    id: "energy_metals",
    name: "Heavy Industry & Metals",
    tagline: "Power plants, mines, steel foundries & robotics",
    bonusText: "+20% Mining & Metallurgy speed, +10% Foundry output",
    startingCash: 90000,
    unlockedSlugs: ["power", "iron_ore", "copper_ore", "coal"],
    starterMaterials: [
      { slug: "power", qty: 180 },
      { slug: "iron_ore", qty: 40 },
      { slug: "copper_ore", qty: 30 },
      { slug: "quartz_sand", qty: 20 },
    ],
  },
  tech: {
    id: "tech",
    name: "Semiconductors & Tech",
    tagline: "Silicon wafers, chip fabs, GPUs & AI servers",
    bonusText: "+20% Chip Fab & Tech speed, -15% Tech build cost",
    startingCash: 95000,
    unlockedSlugs: ["power", "quartz_sand", "crude_oil", "copper_ore"],
    starterMaterials: [
      { slug: "power", qty: 180 },
      { slug: "copper_ore", qty: 25 },
      { slug: "quartz_sand", qty: 40 },
      { slug: "crude_oil", qty: 20 },
    ],
  },
  retail: {
    id: "retail",
    name: "Retail & Trade Syndicate",
    tagline: "High-volume B2C Supermarkets & Electronics Megastores",
    bonusText: "+20% faster Retail Store sales, $115,000 start",
    startingCash: 115000,
    unlockedSlugs: ["power", "wheat", "iron_ore", "oranges"],
    starterMaterials: [
      { slug: "power", qty: 150 },
      { slug: "iron_ore", qty: 20 },
      { slug: "copper_ore", qty: 20 },
      { slug: "quartz_sand", qty: 20 },
    ],
  },
};

export interface TechBranchDef {
  id: "minerals" | "farming" | "production" | "tech";
  name: string;
  subtitle: string;
  itemSlugs: string[];
}

export const TECH_BRANCHES: TechBranchDef[] = [
  {
    id: "minerals",
    name: "Minerals & Energy",
    subtitle: "Raw extraction & industrial power",
    itemSlugs: ["power", "iron_ore", "copper_ore", "coal", "quartz_sand", "lithium", "rare_earths", "crude_oil"],
  },
  {
    id: "farming",
    name: "Farming & Food",
    subtitle: "4-Tier Agriculture, Beverages & Gourmet",
    itemSlugs: [
      "wheat", "oranges", "raw_milk", "cocoa_sugar", "coffee_beans",
      "flour", "pasteurized_milk", "orange_juice", "roasted_coffee",
      "artisan_bread", "gourmet_chocolate", "aged_cheese", "espresso_cans",
      "organic_meal_kit", "luxury_hamper",
    ],
  },
  {
    id: "production",
    name: "Production & Refining",
    subtitle: "Smelting, chemicals, carbon & robotics",
    itemSlugs: ["steel_plates", "aluminum_sheets", "carbon_fiber", "pure_silicon", "copper_wire", "plastics", "lithium_cells", "industrial_motors", "precision_robotics"],
  },
  {
    id: "tech",
    name: "Semiconductors & Tech",
    subtitle: "Chips, GPUs, phones, AI & drones",
    itemSlugs: ["microchip", "gpu_chip", "display", "battery", "mainboard", "casing", "budget_phone", "flagship_phone", "gaming_laptop", "ai_server", "ev_ecu", "auto_drone"],
  },
];

export interface DailyEventDef {
  slug: string;
  title: string;
  description: string;
  badgeColor: "emerald" | "amber" | "sky" | "rose";
  effects: {
    retailDemandMultiplier?: number;
    retailPriceExpectation?: number;
    powerUsageMultiplier?: number;
    mineSpeedMultiplier?: number;
    chipSpeedMultiplier?: number;
    aiServerDemandBonus?: number;
  };
}

export const DAILY_EVENTS: DailyEventDef[] = [
  {
    slug: "ai_hype",
    title: "AI Boom",
    description: "AI Server demand +50%, Tech Assembly power usage +20%.",
    badgeColor: "sky",
    effects: { aiServerDemandBonus: 1.5, powerUsageMultiplier: 1.2 },
  },
  {
    slug: "summer_heatwave",
    title: "Global Heatwave",
    description: "Supermarket & Cafe beverage/food sales +60% faster!",
    badgeColor: "emerald",
    effects: { retailDemandMultiplier: 1.6 },
  },
  {
    slug: "lithium_shortage",
    title: "Lithium Supply Crunch",
    description: "Mines operate -30% slower. Metal & battery prices surge on the exchange.",
    badgeColor: "amber",
    effects: { mineSpeedMultiplier: 0.7 },
  },
  {
    slug: "black_friday",
    title: "Black Friday Week",
    description: "All Retail Stores sell 2x faster, customers expect a ~15% discount.",
    badgeColor: "emerald",
    effects: { retailDemandMultiplier: 2.0, retailPriceExpectation: 0.85 },
  },
  {
    slug: "silicon_breakthrough",
    title: "Lithography Breakthrough",
    description: "Semiconductor Chip Fabs run +25% faster.",
    badgeColor: "sky",
    effects: { chipSpeedMultiplier: 1.25 },
  },
];

export const QUALITY_PRICE_MULTIPLIER: Record<number, number> = {
  1: 1.0,
  2: 1.25,
  3: 1.55,
  4: 1.95,
  5: 2.5,
};

export const QUALITY_TIME_MULTIPLIER: Record<number, number> = {
  1: 1.0,
  2: 1.3,
  3: 1.7,
  4: 2.2,
  5: 2.8,
};

export const RESEARCH_COSTS: Record<number, { cost: number; durationSecRealtime: number; durationSecFast: number }> = {
  2: { cost: 18000, durationSecRealtime: 1800, durationSecFast: 12 },
  3: { cost: 45000, durationSecRealtime: 3600, durationSecFast: 20 },
  4: { cost: 95000, durationSecRealtime: 7200, durationSecFast: 30 },
  5: { cost: 180000, durationSecRealtime: 14400, durationSecFast: 45 },
};

export const SLOT_EXPANSION_COSTS: Record<number, number> = {
  7: 40000,
  8: 65000,
  9: 95000,
  10: 140000,
  11: 200000,
  12: 280000,
};

export const POWER_PLANT_CONFIG: Record<
  string,
  { fuelSlug: string | null; fuelQty: number; outputQty: number; cycleSec: number; label: string }
> = {
  power_plant: {
    fuelSlug: "coal",
    fuelQty: 2,
    outputQty: 30,
    cycleSec: 60,
    label: "Burns 2× Coal & Carbon / min → +30 kWh",
  },
  gas_oil_plant: {
    fuelSlug: "crude_oil",
    fuelQty: 2,
    outputQty: 50,
    cycleSec: 60,
    label: "Burns 2× Crude Oil / min → +50 kWh",
  },
  solar_array: {
    fuelSlug: null,
    fuelQty: 0,
    outputQty: 28,
    cycleSec: 60,
    label: "Zero fuel (Clean Solar) → +28 kWh",
  },
};

export interface MilestoneDef {
  id: string;
  title: string;
  rankTitle: string;
  description: string;
  rewardCash: number;
}

export const MILESTONES: MilestoneDef[] = [
  {
    id: "m1_spark",
    title: "First Spark",
    rankTitle: "Grid Operator",
    description: "Construct any Power Plant and generate Electricity.",
    rewardCash: 10000,
  },
  {
    id: "m2_industrialist",
    title: "Industrialist",
    rankTitle: "Industrialist",
    description: "Own 3+ facilities and reach $150,000 Net Worth.",
    rewardCash: 25000,
  },
  {
    id: "m3_supply",
    title: "Supply Chain Master",
    rankTitle: "Trade Baron",
    description: "Unlock 6+ technologies and execute a B2B Exchange or Contract trade.",
    rewardCash: 45000,
  },
  {
    id: "m4_retail",
    title: "Retail Tycoon",
    rankTitle: "Retail Tycoon",
    description: "Operate a Supermarket or Electronics Megastore with stocked goods.",
    rewardCash: 75000,
  },
  {
    id: "m5_conglomerate",
    title: "Global Conglomerate",
    rankTitle: "Conglomerate",
    description: "Reach $1,000,000 Net Worth and 5+ facilities.",
    rewardCash: 150000,
  },
  {
    id: "m6_oligarch",
    title: "Global Oligarch (Endgame)",
    rankTitle: "Global Oligarch",
    description: "Reach $5,000,000 Net Worth, 8+ facilities, and join or found a Trade Syndicate.",
    rewardCash: 500000,
  },
];

export const TIER3_4_BUILDINGS: Record<string, string> = {
  solar_array: "pure_silicon",
  chip_fab: "pure_silicon",
  component_plant: "lithium_cells",
  assembly: "microchip",
};

export interface ExecutiveDef {
  role: "cmo" | "coo" | "cfo";
  title: string;
  name: string;
  hireCost: number;
  bonusLabel: string;
  description: string;
}

export const EXECUTIVES: ExecutiveDef[] = [
  {
    role: "cmo",
    title: "Chief Marketing Officer (CMO)",
    name: "Elena Vance",
    hireCost: 25000,
    bonusLabel: "+20% Retail Sales Speed",
    description: "Drives store foot traffic and accelerates consumer sales across all Supermarkets and Tech Stores.",
  },
  {
    role: "coo",
    title: "Chief Operating Officer (COO)",
    name: "Marcus Thorne",
    hireCost: 35000,
    bonusLabel: "+15% Production Speed",
    description: "Optimizes factory scheduling and supply lines across all manufacturing and extraction plants.",
  },
  {
    role: "cfo",
    title: "Chief Financial Officer (CFO)",
    name: "Sophia Lin",
    hireCost: 40000,
    bonusLabel: "+25% Stock Dividends & -20% Loan Interest",
    description: "Maximizes equity yields and negotiates lower corporate borrowing rates.",
  },
];

export interface StockDef {
  ticker: string;
  name: string;
  sector: string;
  basePrice: number;
  dividendPerTick: number;
}

export const STOCK_LIST: StockDef[] = [
  { ticker: "NORD", name: "Nordic Mining & Metals", sector: "Energy & Metals", basePrice: 120, dividendPerTick: 0.45 },
  { ticker: "GRNV", name: "GreenValley AgriCorp", sector: "Farming & Food", basePrice: 85, dividendPerTick: 0.32 },
  { ticker: "APEX", name: "Apex Microelectronics", sector: "Semiconductors", basePrice: 240, dividendPerTick: 0.85 },
  { ticker: "MTRT", name: "MetroMart & MegaTech", sector: "Global Retail", basePrice: 160, dividendPerTick: 0.58 },
];

export const LOAN_PACKAGES = [
  { id: "small", label: "Store Expansion Loan", amount: 50000, ratePerTick: 0.005 },
  { id: "medium", label: "Industrial Bond", amount: 150000, ratePerTick: 0.006 },
  { id: "large", label: "Conglomerate Credit Line", amount: 400000, ratePerTick: 0.007 },
];
