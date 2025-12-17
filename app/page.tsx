"use client";

import { useMemo, useState } from "react";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function buildCharset({ lower, upper, numbers, symbols, noAmbiguous }) {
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

  if (noAmbiguous) chars = [...chars].filter((c) => !AMBIGUOUS.has(c)).join("");
  return chars;
}

function getCryptoRandomInt(maxExclusive) {
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

function pickRandomChar(str) {
  return str[getCryptoRandomInt(str.length)];
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = getCryptoRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generatePassword({
  length,
  lower,
  upper,
  numbers,
  symbols,
  noAmbiguous,
  requireEachSelected,
}) {
  const charset = buildCharset({ lower, upper, numbers, symbols, noAmbiguous });
  if (!charset) return "";

  const L = clamp(length, 4, 128);

  const buckets = [];
  if (lower) buckets.push(buildCharset({ lower: true, noAmbiguous }));
  if (upper) buckets.push(buildCharset({ upper: true, noAmbiguous }));
  if (numbers) buckets.push(buildCharset({ numbers: true, noAmbiguous }));
  if (symbols) buckets.push(buildCharset({ symbols: true, noAmbiguous }));

  const passwordChars = [];

  if (requireEachSelected) {
    for (const b of buckets) {
      if (b.length) passwordChars.push(pickRandomChar(b));
    }
  }

  while (passwordChars.length < L) passwordChars.push(pickRandomChar(charset));

  return shuffleArray(passwordChars).join("");
}

function Toggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`group flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition
        ${
          checked
            ? "border-indigo-400/40 bg-indigo-500/10"
            : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
        }`}
      aria-pressed={checked}
    >
      <div className="flex items-center gap-3">
        <span
          className={`h-2.5 w-2.5 rounded-full ring-4 ring-white/5 transition ${
            checked ? "bg-indigo-400" : "bg-white/25"
          }`}
        />
        <span className="text-sm text-slate-100/90">{label}</span>
      </div>

      <div
        className={`flex h-7 w-12 items-center rounded-full border border-white/10 bg-white/10 p-1 transition ${
          checked ? "justify-end" : "justify-start"
        }`}
      >
        <div
          className={`h-5 w-5 rounded-full shadow transition ${
            checked ? "bg-white" : "bg-white/60"
          }`}
        />
      </div>
    </button>
  );
}

export default function Page() {
  const [length, setLength] = useState(16);
  const [lower, setLower] = useState(true);
  const [upper, setUpper] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [noAmbiguous, setNoAmbiguous] = useState(false);
  const [requireEachSelected, setRequireEachSelected] = useState(true);

  const [password, setPassword] = useState("");
  const [toast, setToast] = useState("");

  const charsetSize = useMemo(() => {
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

  function showToast(msg) {
    setToast(msg);
    window.clearTimeout(window.__t);
    window.__t = window.setTimeout(() => setToast(""), 1400);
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
      {/* background blobs */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-[10%] top-[8%] h-[520px] w-[520px] rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="absolute right-[12%] top-[18%] h-[460px] w-[460px] rounded-full bg-pink-500/20 blur-3xl" />
        <div className="absolute bottom-[8%] left-[40%] h-[520px] w-[520px] rounded-full bg-emerald-400/15 blur-3xl" />
      </div>

      <div className="mx-auto grid min-h-screen max-w-4xl place-items-center px-6 py-10">
        <div className="w-full rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Auto Password Generator
            </h1>
            <p className="text-sm text-slate-200/70">
              Modern, secure password generator using{" "}
              <span className="text-slate-100/90">crypto randomness</span>.
            </p>
          </div>

          {/* output */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={password}
              readOnly
              placeholder="Click Generate…"
              className="w-full flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 font-mono text-[15px] text-slate-100/90 outline-none ring-0 placeholder:text-slate-400/60 focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              onClick={copyToClipboard}
              disabled={!password}
              className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 font-semibold transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Copy
            </button>
          </div>

          <button
            onClick={handleGenerate}
            disabled={disabled}
            className="mt-3 w-full rounded-2xl bg-gradient-to-r from-indigo-500 to-pink-500 px-5 py-3.5 font-extrabold tracking-wide shadow-[0_12px_30px_rgba(99,102,241,0.25)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Generate Password
          </button>

          {/* length + badge */}
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-200/80">
                Length: <span className="font-bold text-slate-100">{length}</span>
              </p>
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs text-slate-100/85">
                {strength.label} • ~{strength.bits} bits
              </span>
            </div>

            <input
              type="range"
              min={4}
              max={128}
              value={length}
              onChange={(e) => setLength(parseInt(e.target.value, 10))}
              className="mt-4 w-full accent-indigo-400"
            />

            {/* options */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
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

            {disabled && (
              <p className="mt-4 text-sm text-rose-300">
                Select at least one character type.
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200/60">
            <p>Tip: 14–20 chars + numbers + symbols = strong.</p>
            <h3 className="text-sm text-red-500">© 2025 Waseque Arafat All rights reserved.</h3>
            <p className="font-mono">Length range: 4–128</p>
          </div>
        </div>
      </div>

      {/* toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
          <div className="rounded-full border border-white/10 bg-black/40 px-4 py-2 text-sm text-slate-100 shadow-lg backdrop-blur">
            {toast}
          </div>
        </div>
      )}
    </main>
  );
}

