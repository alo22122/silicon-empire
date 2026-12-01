import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    const db = getDb();
    const user = db
      .prepare("SELECT id, password_hash, is_bot FROM users WHERE username = ?")
      .get(username) as { id: number; password_hash: string; is_bot: number } | undefined;

    if (!user || user.is_bot === 1 || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Ungültiger Benutzername oder Passwort." }, { status: 401 });
    }

    const token = signSessionToken(user.id);
    const res = NextResponse.json({ ok: true, userId: user.id });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
