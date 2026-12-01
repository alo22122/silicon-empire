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
  effectPerLevel: number; // e.g. 0.12 = +12% per level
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

export const NPC_WHOLESALE_MULTIPLIER = 1.75; // +75% teurer als Basispreis

export const BUILDING_DEFS: Record<BuildingType, BuildingDef> = {
  power_plant: {
    type: "power_plant",
    name: "Kraftwerk",
    tier: "Tier 1 · Energie",
    buildCost: 12000,
    buildMaterials: [{ itemSlug: "copper_ore", qty: 10 }, { itemSlug: "quartz_sand", qty: 10 }],
    description: "Erzeugt günstigen Industriestrom für alle Fabriken.",
    upgrades: [
      { id: "turbine_boost", name: "Hochdruck-Turbinen", description: "+15% Produktionsgeschwindigkeit pro Stufe", maxLevel: 3, baseCost: 8000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "grid_storage", name: "Industrie-Pufferspeicher", description: "+12% Strom-Output pro Stufe", maxLevel: 3, baseCost: 10000, effectType: "output", effectPerLevel: 0.12 },
      { id: "smart_dispatch", name: "Lastmanagement-KI", description: "+10% Skalierungseffizienz pro Stufe", maxLevel: 3, baseCost: 9000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  mine: {
    type: "mine",
    name: "Rohstoff-Mine",
    tier: "Tier 1 · Rohstoffe",
    buildCost: 14000,
    buildMaterials: [{ itemSlug: "power", qty: 20 }, { itemSlug: "copper_ore", qty: 5 }],
    description: "Fördert Quarzsand, Kupfererz, Lithium und Seltene Erden.",
    upgrades: [
      { id: "deep_drill", name: "Tiefenbohrer", description: "+14% Fördergeschwindigkeit pro Stufe", maxLevel: 3, baseCost: 9500, effectType: "speed", effectPerLevel: 0.14 },
      { id: "ore_sorter", name: "Laser-Erzsortierung", description: "+10% Fördermenge pro Stufe", maxLevel: 3, baseCost: 11000, effectType: "output", effectPerLevel: 0.10 },
      { id: "solar_microgrid", name: "Solar-Mikronetz", description: "-10% Input-/Strombedarf pro Stufe", maxLevel: 3, baseCost: 8500, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  oil_rig: {
    type: "oil_rig",
    name: "Ölbohrturm",
    tier: "Tier 1 · Rohstoffe",
    buildCost: 15000,
    buildMaterials: [{ itemSlug: "power", qty: 25 }, { itemSlug: "copper_ore", qty: 10 }],
    description: "Fördert Rohöl als Basis für Kunststoffe und Gehäuse.",
    upgrades: [
      { id: "rotary_pump", name: "Hochleistungs-Pumpe", description: "+15% Fördergeschwindigkeit pro Stufe", maxLevel: 3, baseCost: 10000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "pressure_inj", name: "Druck-Injektion", description: "+12% Öl-Output pro Stufe", maxLevel: 3, baseCost: 12000, effectType: "output", effectPerLevel: 0.12 },
      { id: "vapor_recovery", name: "Gas-Rückgewinnung", description: "-10% Betriebskosten/Input pro Stufe", maxLevel: 3, baseCost: 9000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  refinery: {
    type: "refinery",
    name: "Raffinerie",
    tier: "Tier 2 · Veredelung",
    buildCost: 22000,
    buildMaterials: [{ itemSlug: "quartz_sand", qty: 20 }, { itemSlug: "copper_ore", qty: 15 }, { itemSlug: "power", qty: 30 }],
    description: "Veredelt Quarzsand zu Reinem Silizium und Kupfererz zu Kupferdraht.",
    upgrades: [
      { id: "czochralski", name: "Czochralski-Ziehverfahren", description: "+14% Veredelungs-Tempo pro Stufe", maxLevel: 3, baseCost: 14000, effectType: "speed", effectPerLevel: 0.14 },
      { id: "acid_leach", name: "Ultrapure-Reinigung", description: "+10% Ausbeute pro Stufe", maxLevel: 3, baseCost: 16000, effectType: "output", effectPerLevel: 0.10 },
      { id: "heat_recovery", name: "Abwärme-Rekuperation", description: "-12% Rohstoffbedarf pro Stufe", maxLevel: 3, baseCost: 13000, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  chemical_plant: {
    type: "chemical_plant",
    name: "Chemiewerk",
    tier: "Tier 2 · Veredelung",
    buildCost: 24000,
    buildMaterials: [{ itemSlug: "crude_oil", qty: 20 }, { itemSlug: "copper_wire", qty: 10 }, { itemSlug: "power", qty: 30 }],
    description: "Produziert Kunststoffe und hochreine Lithium-Zellen.",
    upgrades: [
      { id: "catalytic_cracker", name: "Katalytischer Cracker", description: "+14% Reaktions-Tempo pro Stufe", maxLevel: 3, baseCost: 15000, effectType: "speed", effectPerLevel: 0.14 },
      { id: "electrolyte_mix", name: "Präzisions-Elektrolyt", description: "+10% Output-Menge pro Stufe", maxLevel: 3, baseCost: 17000, effectType: "output", effectPerLevel: 0.10 },
      { id: "closed_loop", name: "Closed-Loop-Lösungsmittel", description: "-12% Input-Verbrauch pro Stufe", maxLevel: 3, baseCost: 14500, effectType: "efficiency", effectPerLevel: 0.12 },
    ],
  },
  chip_fab: {
    type: "chip_fab",
    name: "Chip-Fabrik",
    tier: "Tier 3 · Bauteile",
    buildCost: 42000,
    buildMaterials: [{ itemSlug: "pure_silicon", qty: 15 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "plastics", qty: 10 }, { itemSlug: "power", qty: 40 }],
    description: "Reinraum-Fertigung für Mikrochips (CPU) und Mainboards.",
    upgrades: [
      { id: "euv_litho", name: "EUV-Lithografie", description: "+16% Fertigungs-Tempo pro Stufe", maxLevel: 3, baseCost: 25000, effectType: "speed", effectPerLevel: 0.16 },
      { id: "iso1_cleanroom", name: "ISO-1 Reinraum", description: "+10% Wafer-Ausbeute pro Stufe", maxLevel: 3, baseCost: 28000, effectType: "output", effectPerLevel: 0.10 },
      { id: "wafer_recycle", name: "Silizium-Wafer-Recycling", description: "-10% Materialverbrauch pro Stufe", maxLevel: 3, baseCost: 22000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  component_plant: {
    type: "component_plant",
    name: "Komponentenwerk",
    tier: "Tier 3 · Bauteile",
    buildCost: 34000,
    buildMaterials: [{ itemSlug: "plastics", qty: 15 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "power", qty: 35 }],
    description: "Fertigt OLED-Displays, Hochleistungs-Akkus und Gehäuse.",
    upgrades: [
      { id: "smt_robotics", name: "SMT-Bestückungsroboter", description: "+15% Taktzeit pro Stufe", maxLevel: 3, baseCost: 20000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "laser_cut", name: "CNC-Laserfertigung", description: "+10% Stückzahl pro Stufe", maxLevel: 3, baseCost: 22000, effectType: "output", effectPerLevel: 0.10 },
      { id: "zero_defect", name: "KI-Qualitätsprüfung", description: "-10% Ausschuss/Inputs pro Stufe", maxLevel: 3, baseCost: 19000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  assembly: {
    type: "assembly",
    name: "Montagehalle",
    tier: "Tier 4 · Endprodukte",
    buildCost: 52000,
    buildMaterials: [{ itemSlug: "microchip", qty: 5 }, { itemSlug: "casing", qty: 10 }, { itemSlug: "copper_wire", qty: 15 }, { itemSlug: "power", qty: 40 }],
    description: "Endmontage von Smartphones, Laptops, KI-Servern und E-Auto-Steuergeräten.",
    upgrades: [
      { id: "kuka_line", name: "Vollautomatisierte Taktstraße", description: "+15% Montage-Tempo pro Stufe", maxLevel: 3, baseCost: 30000, effectType: "speed", effectPerLevel: 0.15 },
      { id: "modular_jigs", name: "Modulare Prüfstände", description: "+10% Endprodukt-Output pro Stufe", maxLevel: 3, baseCost: 32000, effectType: "output", effectPerLevel: 0.10 },
      { id: "lean_logistics", name: "Just-in-Time-Logistik", description: "-10% Bauteil-Verbrauch pro Stufe", maxLevel: 3, baseCost: 26000, effectType: "efficiency", effectPerLevel: 0.10 },
    ],
  },
  retail_store: {
    type: "retail_store",
    name: "Tech-Store",
    tier: "Einzelhandel · B2C",
    buildCost: 28000,
    buildMaterials: [{ itemSlug: "display", qty: 5 }, { itemSlug: "plastics", qty: 15 }, { itemSlug: "power", qty: 25 }],
    description: "Verkauft deine Endprodukte direkt an virtuelle Konsumenten.",
    upgrades: [
      { id: "storefront_mkt", name: "Schaufenster-Marketing", description: "+20% Verkaufsrate pro Stufe", maxLevel: 3, baseCost: 15000, effectType: "retail_rate", effectPerLevel: 0.20 },
      { id: "online_shop", name: "Online-Shop-Integration", description: "+12% Preis-Toleranz der Kunden pro Stufe", maxLevel: 3, baseCost: 18000, effectType: "retail_price_tol", effectPerLevel: 0.12 },
      { id: "vip_lounge", name: "VIP-Kundenservice", description: "+10% Bonus-Umsatz auf Q3+ Produkte pro Stufe", maxLevel: 3, baseCost: 20000, effectType: "retail_quality_margin", effectPerLevel: 0.10 },
    ],
  },
};

export interface DailyEventDef {
  slug: string;
  title: string;
  description: string;
  badgeColor: "emerald" | "amber" | "sky" | "rose";
  effects: {
    retailDemandMultiplier?: number; // e.g. 2.0 = 2x faster sales
    retailPriceExpectation?: number; // e.g. 0.85 = customers expect 15% discount
    powerUsageMultiplier?: number; // e.g. 1.2 = +20% power usage on assembly
    mineSpeedMultiplier?: number; // e.g. 0.7 = -30% mine speed
    chipSpeedMultiplier?: number; // e.g. 1.25 = +25% chip fab speed
    aiServerDemandBonus?: number; // e.g. 1.5 = +50% demand for AI servers
  };
}

export const DAILY_EVENTS: DailyEventDef[] = [
  {
    slug: "ai_hype",
    title: "Neuer KI-Hype",
    description: "Nachfrage nach KI-Servern in Stores & NPC-Verträgen +50 %, Stromverbrauch in der Montage +20 %.",
    badgeColor: "sky",
    effects: { aiServerDemandBonus: 1.5, powerUsageMultiplier: 1.2 },
  },
  {
    slug: "lithium_shortage",
    title: "Lieferketten-Engpass bei Lithium",
    description: "Minen fördern -30 % langsamer. Perfekte Zeit für hohe Akku- und Rohstoffpreise an der Börse.",
    badgeColor: "amber",
    effects: { mineSpeedMultiplier: 0.7 },
  },
  {
    slug: "black_friday",
    title: "Black Friday Woche",
    description: "Kunden in eigenen Tech-Stores kaufen doppelt so schnell, erwarten aber ~15 % Preisnachlass.",
    badgeColor: "emerald",
    effects: { retailDemandMultiplier: 2.0, retailPriceExpectation: 0.85 },
  },
  {
    slug: "silicon_breakthrough",
    title: "Lithografie-Durchbruch",
    description: "Chip-Fabriken arbeiten +25 % schneller. Hohe Bauteil-Verfügbarkeit am Markt.",
    badgeColor: "sky",
    effects: { chipSpeedMultiplier: 1.25 },
  },
  {
    slug: "green_energy_boom",
    title: "Ökostrom-Subvention",
    description: "Kraftwerke und E-Auto-Steuergeräte sind stark gefragt; Store-Verkäufe +25 % schneller.",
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
