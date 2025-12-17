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

  // Ambiguous chars often confused visually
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

function getCryptoRandomInt(maxExclusive) {
  // uniform-ish random int in [0, maxExclusive)
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

function pickRandomChar(str) {
  return str[getCryptoRandomInt(str.length)];
}

function shuffleArray(arr) {
  // Fisher–Yates with crypto randomness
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

  // Build required buckets
  const buckets = [];
  if (lower) buckets.push(buildCharset({ lower: true, noAmbiguous }));
  if (upper) buckets.push(buildCharset({ upper: true, noAmbiguous }));
  if (numbers) buckets.push(buildCharset({ numbers: true, noAmbiguous }));
  if (symbols) buckets.push(buildCharset({ symbols: true, noAmbiguous }));

  const passwordChars = [];

  // Guarantee at least one from each selected type (optional)
  if (requireEachSelected) {
    for (const b of buckets) {
      if (b.length) passwordChars.push(pickRandomChar(b));
    }
  }

  // Fill remaining length
  while (passwordChars.length < L) {
    passwordChars.push(pickRandomChar(charset));
  }

  // Shuffle so required chars aren’t always at front
  return shuffleArray(passwordChars).join("");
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

  const charsetSize = useMemo(() => {
    return buildCharset({ lower, upper, numbers, symbols, noAmbiguous }).length;
  }, [lower, upper, numbers, symbols, noAmbiguous]);

  const strength = useMemo(() => {
    // Rough estimate: entropy ≈ length * log2(charsetSize)
    if (!charsetSize) return { label: "No charset selected", bits: 0 };
    const bits = length * Math.log2(charsetSize);
    let label = "Weak";
    if (bits >= 60) label = "Strong";
    else if (bits >= 45) label = "Good";
    else if (bits >= 28) label = "Okay";
    return { label, bits: Math.round(bits) };
  }, [length, charsetSize]);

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
  }

  async function copyToClipboard() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      alert("Copied!");
    } catch {
      alert("Copy failed. Please copy manually.");
    }
  }

  const disabled = !lower && !upper && !numbers && !symbols;

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Auto Password Generator</h1>
        <p style={styles.subtitle}>
          Generate strong passwords instantly (uses browser crypto randomness).
        </p>

        <div style={styles.outputRow}>
          <input
            style={styles.output}
            value={password}
            placeholder="Click Generate…"
            readOnly
          />
          <button style={styles.button} onClick={copyToClipboard} disabled={!password}>
            Copy
          </button>
        </div>

        <button
          style={{ ...styles.button, width: "100%", marginTop: 10 }}
          onClick={handleGenerate}
          disabled={disabled}
        >
          Generate Password
        </button>

        <div style={styles.section}>
          <div style={styles.rowBetween}>
            <label style={styles.label}>
              Length: <b>{length}</b>
            </label>
            <span style={styles.badge}>
              {strength.label} • ~{strength.bits} bits
            </span>
          </div>

          <input
            type="range"
            min={4}
            max={128}
            value={length}
            onChange={(e) => setLength(parseInt(e.target.value, 10))}
            style={styles.slider}
          />

          <div style={styles.grid}>
            <Check label="Lowercase (a-z)" checked={lower} onChange={setLower} />
            <Check label="Uppercase (A-Z)" checked={upper} onChange={setUpper} />
            <Check label="Numbers (0-9)" checked={numbers} onChange={setNumbers} />
            <Check label="Symbols (!@#...)" checked={symbols} onChange={setSymbols} />
            <Check
              label="Exclude ambiguous (O/0, I/l/1)"
              checked={noAmbiguous}
              onChange={setNoAmbiguous}
            />
            <Check
              label="Require each selected type"
              checked={requireEachSelected}
              onChange={setRequireEachSelected}
            />
          </div>

          {disabled && (
            <p style={styles.warn}>Select at least one character type.</p>
          )}
        </div>

        <footer style={styles.footer}>
          Tip: Use 14–20 chars with symbols + numbers for strong passwords.
        </footer>
      </div>
    </main>
  );
}

function Check({ label, checked, onChange }) {
  return (
    <label style={styles.check}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 20,
    background: "#0b1220",
    color: "#e6edf6",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial',
  },
  card: {
    width: "100%",
    maxWidth: 720,
    background: "#101a2f",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 22,
    boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
  },
  title: { margin: 0, fontSize: 28, letterSpacing: 0.2 },
  subtitle: { marginTop: 8, opacity: 0.85, lineHeight: 1.4 },
  outputRow: { display: "flex", gap: 10, marginTop: 18 },
  output: {
    flex: 1,
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#0b1220",
    color: "#e6edf6",
    fontSize: 16,
    outline: "none",
  },
  button: {
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "#1d4ed8",
    color: "white",
    fontWeight: 700,
    cursor: "pointer",
  },
  section: { marginTop: 18, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.08)" },
  rowBetween: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  label: { fontSize: 14, opacity: 0.9 },
  badge: {
    fontSize: 12,
    padding: "6px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.06)",
  },
  slider: { width: "100%", marginTop: 10 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: 10,
    marginTop: 14,
  },
  check: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    userSelect: "none",
  },
  warn: { marginTop: 12, color: "#fca5a5" },
  footer: { marginTop: 16, opacity: 0.7, fontSize: 12 },
};
