export type ItemCategory = "raw" | "intermediate" | "component" | "end_product";

export type BuildingType =
  | "power_plant"
  | "mine"
  | "oil_rig"
  | "refinery"
  | "chemical_plant"
  | "chip_fab"
  | "component_plant"
  | "assembly"
  | "retail_store";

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
  tier: string;
  buildCost: number;
  buildMaterials: Array<{ itemSlug: string; qty: number }>;
  description: string;
  upgrades: UpgradeDef[];
}

export const NPC_WHOLESALE_MULTIPLIER = 1.75; // +75% markup over base price

export const BUILDING_DEFS: Record<BuildingType, BuildingDef> = {
  power_plant: {
    type: "power_plant",
    name: "Power Plant",
    tier: "Tier 1 · Energy",
    buildCost: 12000,
    buildMaterials: [{ itemSlug: "copper_ore", qty: 10 }, { itemSlug: "quartz_sand", qty: 10 }],
    description: "Generates affordable industrial electricity for all factories.",
    upgrades: [
      { id: "turbine_boost", name: "High-Pressure Turbines", description: "+15% production speed per level", maxLevel: 3, baseCost: 8000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "grid_storage", name: "Grid Buffer Storage", description: "+12% power output per level", maxLevel: 3, baseCost: 10000, effectType: "output", effectPerLevel: 0.12 },
      { id: "smart_dispatch", name: "AI Load Balancing", description: "+10% scaling efficiency per level", maxLevel: 3, baseCost: 9000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  mine: {
    type: "mine",
    name: "Resource Mine",
    tier: "Tier 1 · Raw Materials",
    buildCost: 14000,
    buildMaterials: [{ itemSlug: "power", qty: 20 }, { itemSlug: "copper_ore", qty: 5 }],
    description: "Extracts Quartz Sand, Copper Ore, Lithium, and Rare Earths.",
    upgrades: [
      { id: "deep_drill", name: "Deep Core Drill", description: "+14% extraction speed per level", maxLevel: 3, baseCost: 9500, effectType: "speed", effectPerLevel: 0.14 },
      { id: "ore_sorter", name: "Laser Ore Sorter", description: "+10% ore output per level", maxLevel: 3, baseCost: 11000, effectType: "output", effectPerLevel: 0.10 },
      { id: "solar_microgrid", name: "Solar Microgrid", description: "-10% input/power usage per level", maxLevel: 3, baseCost: 8500, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  oil_rig: {
    type: "oil_rig",
    name: "Oil Rig",
    tier: "Tier 1 · Raw Materials",
    buildCost: 15000,
    buildMaterials: [{ itemSlug: "power", qty: 25 }, { itemSlug: "copper_ore", qty: 10 }],
    description: "Extracts Crude Oil as the base for plastics and casings.",
    upgrades: [
      { id: "rotary_pump", name: "High-Flow Pump", description: "+15% extraction speed per level", maxLevel: 3, baseCost: 10000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "pressure_inj", name: "Pressure Injection", description: "+12% oil output per level", maxLevel: 3, baseCost: 12000, effectType: "output", effectPerLevel: 0.12 },
      { id: "vapor_recovery", name: "Vapor Recovery", description: "-10% operating inputs per level", maxLevel: 3, baseCost: 9000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  refinery: {
    type: "refinery",
    name: "Refinery",
    tier: "Tier 2 · Refining",
    buildCost: 22000,
    buildMaterials: [{ itemSlug: "quartz_sand", qty: 20 }, { itemSlug: "copper_ore", qty: 15 }, { itemSlug: "power", qty: 30 }],
    description: "Refines Quartz Sand into Pure Silicon and Copper Ore into Copper Wire.",
    upgrades: [
      { id: "czochralski", name: "Czochralski Puller", description: "+14% refining speed per level", maxLevel: 3, baseCost: 14000, effectType: "speed", effectPerLevel: 0.14 },
      { id: "acid_leach", name: "Ultrapure Purification", description: "+10% yield per level", maxLevel: 3, baseCost: 16000, effectType: "output", effectPerLevel: 0.10 },
      { id: "heat_recovery", name: "Waste Heat Recovery", description: "-12% raw material usage per level", maxLevel: 3, baseCost: 13000, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  chemical_plant: {
    type: "chemical_plant",
    name: "Chemical Plant",
    tier: "Tier 2 · Refining",
    buildCost: 24000,
    buildMaterials: [{ itemSlug: "crude_oil", qty: 20 }, { itemSlug: "copper_wire", qty: 10 }, { itemSlug: "power", qty: 30 }],
    description: "Produces Plastics and high-purity Lithium Cells.",
    upgrades: [
      { id: "catalytic_cracker", name: "Catalytic Cracker", description: "+14% reaction speed per level", maxLevel: 3, baseCost: 15000, effectType: "speed", effectPerLevel: 0.14 },
      { id: "electrolyte_mix", name: "Precision Electrolyte", description: "+10% output quantity per level", maxLevel: 3, baseCost: 17000, effectType: "output", effectPerLevel: 0.10 },
      { id: "closed_loop", name: "Closed-Loop Solvents", description: "-12% input usage per level", maxLevel: 3, baseCost: 14500, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  chip_fab: {
    type: "chip_fab",
    name: "Chip Fab",
    tier: "Tier 3 · Components",
    buildCost: 42000,
    buildMaterials: [{ itemSlug: "pure_silicon", qty: 15 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "plastics", qty: 10 }, { itemSlug: "power", qty: 40 }],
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
    tier: "Tier 3 · Components",
    buildCost: 34000,
    buildMaterials: [{ itemSlug: "plastics", qty: 15 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "power", qty: 35 }],
    description: "Manufactures OLED Displays, Batteries, and Precision Casings.",
    upgrades: [
      { id: "smt_robotics", name: "SMT Robotics", description: "+15% line speed per level", maxLevel: 3, baseCost: 20000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "laser_cut", name: "CNC Laser Cutting", description: "+10% unit output per level", maxLevel: 3, baseCost: 22000, effectType: "output", effectPerLevel: 0.10 },
      { id: "zero_defect", name: "AI Quality Inspection", description: "-10% defect/inputs per level", maxLevel: 3, baseCost: 19000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  assembly: {
    type: "assembly",
    name: "Assembly Plant",
    tier: "Tier 4 · End Products",
    buildCost: 52000,
    buildMaterials: [{ itemSlug: "microchip", qty: 5 }, { itemSlug: "casing", qty: 10 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "power", qty: 40 }],
    description: "Final assembly of Smartphones, Laptops, AI Servers, and EV ECUs.",
    upgrades: [
      { id: "kuka_line", name: "Automated Line 4.0", description: "+15% assembly speed per level", maxLevel: 3, baseCost: 30000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "modular_jigs", name: "Modular Test Benches", description: "+10% end product output per level", maxLevel: 3, baseCost: 32000, effectType: "output", effectPerLevel: 0.10 },
      { id: "lean_logistics", name: "Just-in-Time Logistics", description: "-10% component usage per level", maxLevel: 3, baseCost: 26000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  retail_store: {
    type: "retail_store",
    name: "Tech Store",
    tier: "Retail · B2C",
    buildCost: 28000,
    buildMaterials: [{ itemSlug: "display", qty: 5 }, { itemSlug: "plastics", qty: 15 }, { itemSlug: "power", qty: 25 }],
    description: "Sells your finished consumer products directly to virtual customers.",
    upgrades: [
      { id: "storefront_mkt", name: "Storefront Marketing", description: "+20% sales rate per level", maxLevel: 3, baseCost: 15000, effectType: "retail_rate", effectPerLevel: 0.20 },
      { id: "online_shop", name: "Online Store Integration", description: "+12% customer price tolerance per level", maxLevel: 3, baseCost: 18000, effectType: "retail_price_tol", effectPerLevel: 0.12 },
      { id: "vip_lounge", name: "VIP Customer Service", description: "+10% bonus margin on Q3+ goods per level", maxLevel: 3, baseCost: 20000, effectType: "retail_quality_margin", effectPerLevel: 0.10 },
    ],
  },
};

export interface TechNodeMeta {
  reqSlug: string | null;
  unlockCost: number;
  unlockDurationSec: number;
}

export const TECH_TREE_META: Record<string, TechNodeMeta> = {
  pure_silicon: { reqSlug: "quartz_sand", unlockCost: 6000, unlockDurationSec: 120 },
  copper_wire: { reqSlug: "copper_ore", unlockCost: 5000, unlockDurationSec: 120 },
  plastics: { reqSlug: "crude_oil", unlockCost: 6000, unlockDurationSec: 120 },
  lithium_cells: { reqSlug: "plastics", unlockCost: 8500, unlockDurationSec: 180 },
  microchip: { reqSlug: "pure_silicon", unlockCost: 15000, unlockDurationSec: 300 },
  display: { reqSlug: "pure_silicon", unlockCost: 14000, unlockDurationSec: 300 },
  battery: { reqSlug: "lithium_cells", unlockCost: 14000, unlockDurationSec: 300 },
  mainboard: { reqSlug: "microchip", unlockCost: 22000, unlockDurationSec: 420 },
  casing: { reqSlug: "plastics", unlockCost: 11000, unlockDurationSec: 240 },
  budget_phone: { reqSlug: "microchip", unlockCost: 30000, unlockDurationSec: 600 },
  flagship_phone: { reqSlug: "mainboard", unlockCost: 45000, unlockDurationSec: 780 },
  gaming_laptop: { reqSlug: "mainboard", unlockCost: 50000, unlockDurationSec: 840 },
  ai_server: { reqSlug: "mainboard", unlockCost: 65000, unlockDurationSec: 900 },
  ev_ecu: { reqSlug: "mainboard", unlockCost: 42000, unlockDurationSec: 720 },
};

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
    description: "AI Server demand in Tech Stores & NPC Contracts +50%, Assembly power usage +20%.",
    badgeColor: "sky",
    effects: { aiServerDemandBonus: 1.5, powerUsageMultiplier: 1.2 },
  },
  {
    slug: "lithium_shortage",
    title: "Lithium Supply Crunch",
    description: "Mines operate -30% slower. Battery & raw material prices surge on the exchange.",
    badgeColor: "amber",
    effects: { mineSpeedMultiplier: 0.7 },
  },
  {
    slug: "black_friday",
    title: "Black Friday Week",
    description: "Customers in your Tech Stores buy 2x faster, but expect a ~15% discount.",
    badgeColor: "emerald",
    effects: { retailDemandMultiplier: 2.0, retailPriceExpectation: 0.85 },
  },
  {
    slug: "silicon_breakthrough",
    title: "Lithography Breakthrough",
    description: "Chip Fabs run +25% faster. High component supply on the market.",
    badgeColor: "sky",
    effects: { chipSpeedMultiplier: 1.25 },
  },
  {
    slug: "green_energy_boom",
    title: "Clean Energy Subsidies",
    description: "Power plants & EV Control Units are in high demand; Tech Store sales +25% faster.",
    badgeColor: "emerald",
    effects: { retailDemandMultiplier: 1.25 },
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
