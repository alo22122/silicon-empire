"use client";

import { useState } from "react";
import { Cpu, Building2, Lock, User } from "lucide-react";

interface AuthScreenProps {
  onSuccess: () => void;
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, company_name: companyName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Anmeldung fehlgeschlagen.");
      } else {
        onSuccess();
      }
    } catch {
      setError("Netzwerkfehler beim Verbinden.");
    } finally {
      setLoading(false);
    }
  }

  async function loginDemo() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "ceo", password: "tycoon123" }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Demo-Login fehlgeschlagen.");
      else onSuccess();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0c1117]">
      <div className="w-full max-w-md bg-[#131a24] border border-slate-800 rounded-xl p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">Silicon Empire</h1>
            <p className="text-xs text-slate-400">Tech-Konzern Idle-Tycoon · Lokaler Prototyp</p>
          </div>
        </div>

        <div className="flex rounded-lg bg-[#0c1117] p-1 border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition ${
              mode === "login" ? "bg-slate-800 text-slate-100" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Anmelden
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition ${
              mode === "register" ? "bg-slate-800 text-slate-100" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Konzern gründen
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Benutzername</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="z. B. ceo"
                className="w-full pl-9 pr-3 py-2 bg-[#0c1117] border border-slate-700 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Firmenname</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="z. B. Quantum Semiconductors AG"
                  className="w-full pl-9 pr-3 py-2 bg-[#0c1117] border border-slate-700 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Passwort</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-9 pr-3 py-2 bg-[#0c1117] border border-slate-700 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium text-sm transition cursor-pointer"
          >
            {loading ? "Lädt..." : mode === "login" ? "Einloggen" : "Neuen Konzern starten ($75.000)"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Demo-Account (Helios Tech AG)</span>
            <span className="font-mono text-slate-300">ceo / tycoon123</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={loginDemo}
            className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition cursor-pointer"
          >
            Direkt als Demo-Konzern einloggen
          </button>
        </div>
      </div>
    </div>
  );
}
