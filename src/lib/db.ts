import { DatabaseSync } from "node:sqlite";
import path from "path";
import { seedDatabase } from "./seed";

export type DbClient = DatabaseSync & {
  transaction: <T>(fn: () => T) => () => T;
};

const DB_PATH = path.join(process.cwd(), "game.db");

let globalDb: DbClient | null = null;

export function getDb(): DbClient {
  if (globalDb) return globalDb;

  const raw = new DatabaseSync(DB_PATH);
  raw.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const db = raw as DbClient;
  db.transaction = <T>(fn: () => T) => {
    return () => {
      db.exec("BEGIN");
      try {
        const res = fn();
        db.exec("COMMIT");
        return res;
      } catch (err) {
        try {
          db.exec("ROLLBACK");
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    };
  };

  initSchema(db);
  seedDatabase(db);

  globalDb = db;
  return db;
}

function initSchema(db: DbClient) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      company_name TEXT NOT NULL,
      cash REAL DEFAULT 75000.0,
      max_slots INTEGER DEFAULT 6,
      is_bot INTEGER DEFAULT 0,
      bot_specialty TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      base_npc_price REAL NOT NULL,
      production_time_sec INTEGER NOT NULL,
      building_type TEXT NOT NULL,
      unit_label TEXT DEFAULT 'Stk',
      description TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      output_item_id INTEGER NOT NULL,
      output_quantity INTEGER NOT NULL,
      input_item_id INTEGER NOT NULL,
      input_quantity INTEGER NOT NULL,
      FOREIGN KEY (output_item_id) REFERENCES items(id),
      FOREIGN KEY (input_item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quality INTEGER DEFAULT 1,
      quantity INTEGER DEFAULT 0,
      UNIQUE(user_id, item_id, quality),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      building_type TEXT NOT NULL,
      name TEXT NOT NULL,
      level INTEGER DEFAULT 1,
      slot_index INTEGER NOT NULL,
      upgrades_json TEXT DEFAULT '{}',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS production_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quality INTEGER DEFAULT 1,
      quantity INTEGER NOT NULL,
      start_time INTEGER NOT NULL,
      end_time INTEGER NOT NULL,
      FOREIGN KEY (building_id) REFERENCES buildings(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS retail_stock (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      building_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quality INTEGER DEFAULT 1,
      quantity INTEGER NOT NULL,
      sell_price REAL NOT NULL,
      last_calculated_at INTEGER NOT NULL,
      pending_revenue REAL DEFAULT 0.0,
      sold_total INTEGER DEFAULT 0,
      UNIQUE(building_id, item_id, quality),
      FOREIGN KEY (building_id) REFERENCES buildings(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS market_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      order_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      quality INTEGER DEFAULT 1,
      quantity_remaining INTEGER NOT NULL,
      price_per_unit REAL NOT NULL,
      escrow_cash REAL DEFAULT 0.0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS npc_contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client_name TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      min_quality INTEGER DEFAULT 1,
      quantity_required INTEGER NOT NULL,
      reward_total REAL NOT NULL,
      expires_at INTEGER NOT NULL,
      status TEXT DEFAULT 'active',
      claimed_by_user_id INTEGER,
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS research_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      unlocked_quality INTEGER DEFAULT 1,
      UNIQUE(user_id, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS research_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      target_quality INTEGER NOT NULL,
      start_time INTEGER NOT NULL,
      end_time INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS game_state (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      channel TEXT DEFAULT 'global',
      message TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS syndicates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      tag TEXT NOT NULL,
      founder_id INTEGER NOT NULL,
      description TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (founder_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS syndicate_members (
      user_id INTEGER PRIMARY KEY,
      syndicate_id INTEGER NOT NULL,
      role TEXT DEFAULT 'member',
      joined_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (syndicate_id) REFERENCES syndicates(id)
    );

    CREATE TABLE IF NOT EXISTS power_plant_state (
      building_id INTEGER PRIMARY KEY,
      last_tick INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      status_msg TEXT NOT NULL DEFAULT 'Active · Generating',
      FOREIGN KEY (building_id) REFERENCES buildings(id)
    );

    CREATE TABLE IF NOT EXISTS user_milestones (
      user_id INTEGER NOT NULL,
      milestone_id TEXT NOT NULL,
      claimed_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, milestone_id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS user_loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      principal REAL NOT NULL,
      interest_rate REAL NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS user_executives (
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      level INTEGER NOT NULL DEFAULT 1,
      hired_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, role),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS stock_holdings (
      user_id INTEGER NOT NULL,
      ticker TEXT NOT NULL,
      shares INTEGER NOT NULL,
      avg_price REAL NOT NULL,
      PRIMARY KEY (user_id, ticker),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS auto_routes (
      user_id INTEGER NOT NULL,
      route_type TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (user_id, route_type),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
}
