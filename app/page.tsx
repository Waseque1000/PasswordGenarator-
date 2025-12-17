"use client";

import { useMemo, useState } from "react";

/* ================== Utils ================== */
function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

type CharsetOptions = {
  lower?: boolean;
  upper?: boolean;
  numbers?: boolean;
  symbols?: boolean;
  noAmbiguous?: boolean;
};

function buildCharset({
  lower,
  upper,
  numbers,
  symbols,
  noAmbiguous,
}: CharsetOptions): string {
  const LOWER = "abcdefghijklmnopqrstuvwxyz";
  const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const NUM = "0123456789";
  const SYM = "!@#$%^&*()-_=+[]{};:,.<>?/|~";

  const AMBIGUOUS = new Set(["0", "O", "o", "1", "l", "I"]);

  let chars = "";
  if (lower) chars += LOWER;
  if (upper) chars += UPPER;
  if (numbers) chars += NUM;
  if (symbols) chars += SYM;

  if (noAmbiguous) {
    chars = [...chars].filter((c) => !AMBIGUOUS.has(c)).join("");
  }
  return chars;
}

function getCryptoRandomInt(maxExclusive: number): number {
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

function pickRandomChar(str: string): string {
  return str[getCryptoRandomInt(str.length)];
}

function shuffleArray(arr: string[]): string[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = getCryptoRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ================== Generator ================== */
type GenerateOptions = {
  length: number;
  lower: boolean;
  upper: boolean;
  numbers: boolean;
  symbols: boolean;
  noAmbiguous: boolean;
  requireEachSelected: boolean;
};

function generatePassword({
  length,
  lower,
  upper,
  numbers,
  symbols,
  noAmbiguous,
  requireEachSelected,
}: GenerateOptions): string {
  const charset = buildCharset({ lower, upper, numbers, symbols, noAmbiguous });
  if (!charset) return "";

  const L = clamp(length, 4, 128);

  const buckets: string[] = [];
  if (lower) buckets.push(buildCharset({ lower: true, noAmbiguous }));
  if (upper) buckets.push(buildCharset({ upper: true, noAmbiguous }));
  if (numbers) buckets.push(buildCharset({ numbers: true, noAmbiguous }));
  if (symbols) buckets.push(buildCharset({ symbols: true, noAmbiguous }));

  const passwordChars: string[] = [];

  if (requireEachSelected) {
    for (const b of buckets) {
      if (b.length) passwordChars.push(pickRandomChar(b));
    }
  }

  while (passwordChars.length < L) {
    passwordChars.push(pickRandomChar(charset));
  }

  return shuffleArray(passwordChars).join("");
}

/* ================== Toggle ================== */
type ToggleProps = {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
};

function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition
        ${
          checked
            ? "border-indigo-400/40 bg-indigo-500/10"
            : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
        }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`h-2.5 w-2.5 rounded-full ring-4 ring-white/5 ${
            checked ? "bg-indigo-400" : "bg-white/25"
          }`}
        />
        <span className="text-sm text-slate-100/90">{label}</span>
      </div>

      <div
        className={`flex h-7 w-12 items-center rounded-full border border-white/10 bg-white/10 p-1 ${
          checked ? "justify-end" : "justify-start"
        }`}
      >
        <div
          className={`h-5 w-5 rounded-full shadow ${
            checked ? "bg-white" : "bg-white/60"
          }`}
        />
      </div>
    </button>
  );
}

/* ================== Page ================== */
export default function Page() {
  const [length, setLength] = useState<number>(16);
  const [lower, setLower] = useState<boolean>(true);
  const [upper, setUpper] = useState<boolean>(true);
  const [numbers, setNumbers] = useState<boolean>(true);
  const [symbols, setSymbols] = useState<boolean>(true);
  const [noAmbiguous, setNoAmbiguous] = useState<boolean>(false);
  const [requireEachSelected, setRequireEachSelected] =
    useState<boolean>(true);

  const [password, setPassword] = useState<string>("");
  const [toast, setToast] = useState<string>("");

  const charsetSize = useMemo<number>(() => {
    return buildCharset({ lower, upper, numbers, symbols, noAmbiguous }).length;
  }, [lower, upper, numbers, symbols, noAmbiguous]);

  const strength = useMemo(() => {
    if (!charsetSize) return { label: "No charset selected", bits: 0 };
    const bits = length * Math.log2(charsetSize);
    let label = "Weak";
    if (bits >= 60) label = "Strong";
    else if (bits >= 45) label = "Good";
    else if (bits >= 28) label = "Okay";
    return { label, bits: Math.round(bits) };
  }, [length, charsetSize]);

  function showToast(msg: string) {
    setToast(msg);
    window.clearTimeout((window as any).__t);
    (window as any).__t = window.setTimeout(() => setToast(""), 1400);
  }

  function handleGenerate() {
    const p = generatePassword({
      length,
      lower,
      upper,
      numbers,
      symbols,
      noAmbiguous,
      requireEachSelected,
    });
    setPassword(p);
    if (p) showToast("Generated ✅");
  }

  async function copyToClipboard() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      showToast("Copied ✅");
    } catch {
      showToast("Copy failed ❌");
    }
  }

  const disabled = !lower && !upper && !numbers && !symbols;

  return (
    <main className="min-h-screen bg-[#070b16] text-slate-100">
      {/* Background blobs */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-[10%] top-[8%] h-[520px] w-[520px] rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="absolute right-[12%] top-[18%] h-[460px] w-[460px] rounded-full bg-pink-500/20 blur-3xl" />
        <div className="absolute bottom-[8%] left-[40%] h-[520px] w-[520px] rounded-full bg-emerald-400/15 blur-3xl" />
      </div>

      <div className="mx-auto grid min-h-screen max-w-4xl place-items-center px-6 py-10">
        <div className="w-full rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
          <h1 className="text-3xl font-extrabold">Auto Password Generator</h1>
          <p className="mt-1 text-sm text-slate-300">
            Secure password generator using crypto randomness.
          </p>

          {/* Output */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={password}
              readOnly
              placeholder="Click Generate…"
              className="flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 font-mono text-sm text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              onClick={copyToClipboard}
              disabled={!password}
              className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 font-semibold hover:bg-white/15 disabled:opacity-50"
            >
              Copy
            </button>
          </div>

          <button
            onClick={handleGenerate}
            disabled={disabled}
            className="mt-3 w-full rounded-2xl bg-gradient-to-r from-indigo-500 to-pink-500 py-3.5 font-bold shadow-lg disabled:opacity-50"
          >
            Generate Password
          </button>

          {/* Controls */}
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex justify-between">
              <p>Length: <b>{length}</b></p>
              <span className="text-xs">{strength.label} • {strength.bits} bits</span>
            </div>

            <input
              type="range"
              min={4}
              max={128}
              value={length}
              onChange={(e) => setLength(parseInt(e.target.value))}
              className="mt-4 w-full accent-indigo-400"
            />

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Toggle label="Lowercase (a-z)" checked={lower} onChange={setLower} />
              <Toggle label="Uppercase (A-Z)" checked={upper} onChange={setUpper} />
              <Toggle label="Numbers (0-9)" checked={numbers} onChange={setNumbers} />
              <Toggle label="Symbols (!@#...)" checked={symbols} onChange={setSymbols} />
              <Toggle
                label="Exclude ambiguous (O/0, I/l/1)"
                checked={noAmbiguous}
                onChange={setNoAmbiguous}
              />
              <Toggle
                label="Require each selected type"
                checked={requireEachSelected}
                onChange={setRequireEachSelected}
              />
            </div>
          </div>

          <footer className="mt-6 flex justify-between text-xs text-slate-400">
            <span>Tip: 14–20 chars recommended</span>
            <span>© 2025 Waseque Arafat</span>
          </footer>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-4 py-2 text-sm backdrop-blur">
          {toast}
        </div>
      )}
    </main>
  );
}
