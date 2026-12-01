import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { DAILY_EVENTS } from "@/lib/catalog";
import { advanceGameTime, getGameState, runBotTick } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();

    if (action === "toggle_speed") {
      const state = getGameState(db);
      const nextMode = state.speedMode === "fast" ? "realtime" : "fast";
      db.prepare("UPDATE game_state SET value = ? WHERE key = 'speed_mode'").run(nextMode);
      return NextResponse.json({ ok: true, speedMode: nextMode });
    }

    if (action === "advance_time") {
      const seconds = Math.max(60, Math.min(86400 * 7, Number(body.seconds || 3600)));
      advanceGameTime(db, seconds);
      return NextResponse.json({ ok: true });
    }

    if (action === "rotate_event") {
      const state = getGameState(db);
      const idx = DAILY_EVENTS.findIndex((e) => e.slug === state.activeEvent.slug);
      const nextEvent = DAILY_EVENTS[(idx + 1) % DAILY_EVENTS.length];
      db.prepare("UPDATE game_state SET value = ? WHERE key = 'active_event_slug'").run(nextEvent.slug);
      db.prepare("UPDATE game_state SET value = ? WHERE key = 'event_started_at'").run(String(state.gameNow));
      return NextResponse.json({ ok: true, activeEvent: nextEvent });
    }

    if (action === "bot_tick") {
      const logs = runBotTick(db);
      return NextResponse.json({ ok: true, logs });
    }

    return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
