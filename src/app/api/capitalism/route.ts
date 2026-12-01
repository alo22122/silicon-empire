import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { EXECUTIVES, LOAN_PACKAGES, STOCK_LIST } from "@/lib/catalog";
import { addTransaction, getGameNow, getStockPrice } from "@/lib/game-engine";

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await req.json();
    const action = body.action as string;
    const db = getDb();
    const now = getGameNow(db);
    const tickCount = Math.floor(now / 60);

    const user = db.prepare("SELECT id, cash FROM users WHERE id = ?").get(userId) as
      | { id: number; cash: number }
      | undefined;
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    if (action === "take_loan") {
      const pkg = LOAN_PACKAGES.find((p) => p.id === body.packageId);
      if (!pkg) return NextResponse.json({ error: "Invalid loan package." }, { status: 400 });
      const activeLoans = (
        db.prepare("SELECT COUNT(*) as c FROM user_loans WHERE user_id = ?").get(userId) as { c: number }
      ).c;
      if (activeLoans >= 3) return NextResponse.json({ error: "Maximum 3 active loans at once." }, { status: 400 });

      const tx = db.transaction(() => {
        db.prepare("INSERT INTO user_loans (user_id, principal, interest_rate, created_at) VALUES (?, ?, ?, ?)").run(
          userId,
          pkg.amount,
          pkg.ratePerTick,
          now
        );
        db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(pkg.amount, userId);
        addTransaction(db, userId, "loan", pkg.amount, `Issued ${pkg.label} (+$${pkg.amount.toLocaleString("en-US")})`, now);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "repay_loan") {
      const loanId = Number(body.loanId);
      const loan = db.prepare("SELECT * FROM user_loans WHERE id = ? AND user_id = ?").get(loanId, userId) as
        | { id: number; principal: number }
        | undefined;
      if (!loan) return NextResponse.json({ error: "Loan not found." }, { status: 404 });
      if (user.cash < loan.principal) return NextResponse.json({ error: "Insufficient cash to repay principal." }, { status: 400 });

      const tx = db.transaction(() => {
        db.prepare("DELETE FROM user_loans WHERE id = ?").run(loanId);
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(loan.principal, userId);
        addTransaction(db, userId, "loan_repay", -loan.principal, `Repaid Loan Principal (-$${loan.principal.toLocaleString("en-US")})`, now);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "hire_executive") {
      const execDef = EXECUTIVES.find((e) => e.role === body.role);
      if (!execDef) return NextResponse.json({ error: "Invalid executive role." }, { status: 400 });
      const already = db
        .prepare("SELECT 1 FROM user_executives WHERE user_id = ? AND role = ?")
        .get(userId, execDef.role);
      if (already) return NextResponse.json({ error: `${execDef.title} is already hired.` }, { status: 400 });
      if (user.cash < execDef.hireCost) {
        return NextResponse.json({ error: `Insufficient funds ($${execDef.hireCost.toLocaleString("en-US")} needed).` }, { status: 400 });
      }

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(execDef.hireCost, userId);
        db.prepare("INSERT INTO user_executives (user_id, role, level, hired_at) VALUES (?, ?, 1, ?)").run(
          userId,
          execDef.role,
          now
        );
        addTransaction(db, userId, "executive", -execDef.hireCost, `Hired ${execDef.title}: ${execDef.name}`, now);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "buy_stock") {
      const ticker = String(body.ticker || "").toUpperCase();
      const shares = Math.max(1, Math.floor(Number(body.shares) || 0));
      const st = STOCK_LIST.find((s) => s.ticker === ticker);
      if (!st) return NextResponse.json({ error: "Unknown ticker." }, { status: 400 });

      const price = getStockPrice(ticker, tickCount);
      const total = Number((price * shares).toFixed(2));
      if (user.cash < total) return NextResponse.json({ error: `Insufficient funds ($${total.toLocaleString("en-US")} needed).` }, { status: 400 });

      const existing = db
        .prepare("SELECT shares, avg_price FROM stock_holdings WHERE user_id = ? AND ticker = ?")
        .get(userId, ticker) as { shares: number; avg_price: number } | undefined;

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash - ? WHERE id = ?").run(total, userId);
        if (existing) {
          const newShares = existing.shares + shares;
          const newAvg = Number(((existing.shares * existing.avg_price + total) / newShares).toFixed(2));
          db.prepare("UPDATE stock_holdings SET shares = ?, avg_price = ? WHERE user_id = ? AND ticker = ?").run(
            newShares,
            newAvg,
            userId,
            ticker
          );
        } else {
          db.prepare("INSERT INTO stock_holdings (user_id, ticker, shares, avg_price) VALUES (?, ?, ?, ?)").run(
            userId,
            ticker,
            shares,
            price
          );
        }
        addTransaction(db, userId, "stock_buy", -total, `Bought ${shares}× ${ticker} @ $${price}`, now);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "sell_stock") {
      const ticker = String(body.ticker || "").toUpperCase();
      const shares = Math.max(1, Math.floor(Number(body.shares) || 0));
      const existing = db
        .prepare("SELECT shares FROM stock_holdings WHERE user_id = ? AND ticker = ?")
        .get(userId, ticker) as { shares: number } | undefined;
      if (!existing || existing.shares < shares) {
        return NextResponse.json({ error: "Insufficient shares owned." }, { status: 400 });
      }

      const price = getStockPrice(ticker, tickCount);
      const total = Number((price * shares).toFixed(2));

      const tx = db.transaction(() => {
        db.prepare("UPDATE users SET cash = cash + ? WHERE id = ?").run(total, userId);
        const rem = existing.shares - shares;
        if (rem <= 0) {
          db.prepare("DELETE FROM stock_holdings WHERE user_id = ? AND ticker = ?").run(userId, ticker);
        } else {
          db.prepare("UPDATE stock_holdings SET shares = ? WHERE user_id = ? AND ticker = ?").run(rem, userId, ticker);
        }
        addTransaction(db, userId, "stock_sell", total, `Sold ${shares}× ${ticker} @ $${price}`, now);
      });
      tx();
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_route") {
      const routeType = String(body.routeType || "auto_restock");
      const cur = db
        .prepare("SELECT enabled FROM auto_routes WHERE user_id = ? AND route_type = ?")
        .get(userId, routeType) as { enabled: number } | undefined;
      const next = cur?.enabled === 1 ? 0 : 1;
      db.prepare("INSERT OR REPLACE INTO auto_routes (user_id, route_type, enabled) VALUES (?, ?, ?)").run(
        userId,
        routeType,
        next
      );
      return NextResponse.json({ ok: true, enabled: next === 1 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
