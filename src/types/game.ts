import type { BuildingType, DailyEventDef, ItemCategory } from "@/lib/catalog";

export interface ItemDto {
  id: number;
  slug: string;
  name: string;
  category: ItemCategory;
  base_npc_price: number;
  production_time_sec: number;
  building_type: BuildingType;
  unit_label: string;
  description: string;
}

export interface RecipeDto {
  id: number;
  output_item_id: number;
  output_quantity: number;
  input_item_id: number;
  input_quantity: number;
  input_slug: string;
  input_name: string;
  input_unit: string;
}

export interface BuildingDto {
  id: number;
  user_id: number;
  building_type: BuildingType;
  name: string;
  level: number;
  slot_index: number;
  upgrades: Record<string, number>;
  bonuses: {
    sameTypeCount: number;
    specializationSpeedBonus: number;
    totalSpeedMultiplier: number;
    outputMultiplier: number;
    inputEfficiencyMultiplier: number;
    retailRateMultiplier: number;
    retailPriceTolMultiplier: number;
    retailQualityMarginBonus: number;
  };
  powerState?: {
    active: boolean;
    statusMsg: string;
    lastTick: number;
  } | null;
}

export interface ProductionJobDto {
  id: number;
  building_id: number;
  item_id: number;
  quality: number;
  quantity: number;
  start_time: number;
  end_time: number;
  item_name: string;
  item_slug: string;
  unit_label: string;
}

export interface InventoryDto {
  id: number;
  item_id: number;
  quality: number;
  quantity: number;
  slug: string;
  name: string;
  category: ItemCategory;
  base_npc_price: number;
  unit_label: string;
}

export interface RetailStockDto {
  id: number;
  building_id: number;
  item_id: number;
  quality: number;
  quantity: number;
  sell_price: number;
  last_calculated_at: number;
  pending_revenue: number;
  sold_total: number;
  item_name: string;
  item_slug: string;
  base_npc_price: number;
  building_name: string;
}

export interface MarketOrderDto {
  id: number;
  user_id: number;
  order_type: "sell" | "buy";
  item_id: number;
  quality: number;
  quantity_remaining: number;
  price_per_unit: number;
  escrow_cash: number;
  created_at: number;
  item_name: string;
  item_slug: string;
  category: ItemCategory;
  base_npc_price: number;
  unit_label: string;
  trader_name: string;
  trader_is_bot: number;
}

export interface NpcContractDto {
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
  unit_label: string;
}

export interface ResearchProgressDto {
  item_id: number;
  unlocked_quality: number;
}

export interface ResearchJobDto {
  id: number;
  item_id: number;
  target_quality: number;
  start_time: number;
  end_time: number;
  item_name: string;
}

export interface TransactionDto {
  id: number;
  type: string;
  amount: number;
  description: string;
  created_at: number;
}

export interface BotDto {
  id: number;
  company_name: string;
  cash: number;
  bot_specialty: string;
}

export interface FullGameState {
  authenticated: true;
  user: {
    id: number;
    username: string;
    company_name: string;
    cash: number;
    max_slots: number;
    specialization: string;
    is_admin: boolean;
    created_at: number;
  };
  gameState: {
    gameNow: number;
    timeOffsetSec: number;
    speedMode: "fast" | "realtime";
    activeEvent: DailyEventDef;
    eventStartedAt: number;
  };
  items: ItemDto[];
  recipes: RecipeDto[];
  buildings: BuildingDto[];
  productionJobs: ProductionJobDto[];
  inventory: InventoryDto[];
  retailStock: RetailStockDto[];
  marketOrders: MarketOrderDto[];
  npcContracts: NpcContractDto[];
  researchProgress: ResearchProgressDto[];
  researchJobs: ResearchJobDto[];
  transactions: TransactionDto[];
  bots: BotDto[];
  leaderboard: Array<{
    id: number;
    company_name: string;
    cash: number;
    is_bot: number;
    specialization: string;
    building_count: number;
    inv_value: number;
    syndicate_tag: string | null;
  }>;
  chatMessages: Array<{
    id: number;
    channel: string;
    message: string;
    created_at: number;
    company_name: string;
    is_bot: number;
    syndicate_tag: string | null;
  }>;
  syndicates: Array<{
    id: number;
    name: string;
    tag: string;
    description: string;
    member_count: number;
  }>;
  mySyndicateId: number | null;
  claimedMilestones: string[];
  netWorthBreakdown: {
    cash: number;
    buildingsValue: number;
    inventoryValue: number;
    netWorth: number;
  };
  tickInfo: {
    tickCount: number;
    nextTickInSec: number;
  };
  loans: Array<{ id: number; principal: number; interest_rate: number; created_at: number }>;
  executives: Array<{ role: string; level: number; hired_at: number }>;
  stocks: Array<{
    ticker: string;
    name: string;
    sector: string;
    currentPrice: number;
    dividendPerTick: number;
    sharesOwned: number;
    avgPrice: number;
  }>;
  autoRestockEnabled: boolean;
}
