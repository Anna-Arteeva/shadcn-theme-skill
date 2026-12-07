#!/usr/bin/env node
// Zero-dependency color helper for the shadcn-theme skill.
// Colour math done by hand drifts; run this instead of estimating.
//
//   node color.mjs to-oklch <color>...          convert hex / rgb() / hsl() to oklch()
//   node color.mjs to-hex <color>...            convert anything (incl. oklch) back to hex
//   node color.mjs contrast <a> <b>             WCAG contrast ratio
//   node color.mjs fg <background>              best near-white / near-black text colour for a fill (value on stdout, ratios on stderr)
//   node color.mjs shade <color> <L>            same hue + chroma at lightness L (0-1), gamut-clamped
//   node color.mjs mix <a> <b> <pct>            mix in OKLab; pct = share of b (0-100)
//   node color.mjs convert <file.css>           rewrite colour literals as oklch() in place (comments untouched)
//   node color.mjs check <file.css>             validate a generated globals.css

import { readFileSync, writeFileSync } from "node:fs";

const REQUIRED = [
  "background", "foreground", "card", "card-foreground", "popover", "popover-foreground",
  "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground",
  "accent", "accent-foreground", "destructive", "border", "input", "ring",
  "chart-1", "chart-2", "chart-3", "chart-4", "chart-5",
  "sidebar", "sidebar-foreground", "sidebar-primary", "sidebar-primary-foreground",
  "sidebar-accent", "sidebar-accent-foreground", "sidebar-border", "sidebar-ring",
];
const NAMED = { white: "#ffffff", black: "#000000", transparent: "#00000000" };

// ---------- conversions ----------
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function linToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function oklabToLin([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const lchToLab = ([L, C, h]) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
function labToLch([L, a, b]) {
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, C, C < 0.0005 ? 0 : h];
}
const inGamut = (lin) => lin.every((c) => c >= -0.0005 && c <= 1.0005);
// Reduce chroma until the colour fits sRGB.
function clampLch([L, C, h]) {
  L = Math.min(1, Math.max(0, L));
  if (inGamut(oklabToLin(lchToLab([L, C, h])))) return [L, C, h];
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklabToLin(lchToLab([L, mid, h])))) lo = mid; else hi = mid;
  }
  return [L, lo, h];
}
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}

// ---------- parsing ----------
const num = (s, scale = 1) => (s.endsWith("%") ? (parseFloat(s) / 100) * scale : parseFloat(s));
const parts = (body) => body.replace(/[,/]/g, " ").trim().split(/\s+/);

// Returns { lch: [L, C, h], alpha } or null.
function parse(input) {
  let s = String(input).trim().toLowerCase();
  if (NAMED[s]) s = NAMED[s];
  let m;
  if ((m = s.match(/^#([0-9a-f]{3,8})$/))) {
    let hex = m[1];
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join("");
    if (hex.length !== 6 && hex.length !== 8) return null;
    const v = [0, 2, 4, 6].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return { lch: labToLch(linToOklab(v.slice(0, 3).map(toLin))), alpha: hex.length === 8 ? v[3] : 1 };
  }
  if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
    const p = parts(m[1]);
    if (p.length < 3) return null;
    const rgb = p.slice(0, 3).map((x) => (x.endsWith("%") ? parseFloat(x) / 100 : parseFloat(x) / 255));
    return { lch: labToLch(linToOklab(rgb.map(toLin))), alpha: p[3] ? num(p[3]) : 1 };
  }
  if ((m = s.match(/^hsla?\(([^)]+)\)$/))) {
    const p = parts(m[1]);
    if (p.length < 3) return null;
    const rgb = hslToRgb(parseFloat(p[0]), num(p[1]), num(p[2]));
    return { lch: labToLch(linToOklab(rgb.map(toLin))), alpha: p[3] ? num(p[3]) : 1 };
  }
  if ((m = s.match(/^oklch\(([^)]+)\)$/))) {
    const p = parts(m[1]);
    if (p.length < 3) return null;
    const hue = p[2] === "none" ? 0 : parseFloat(p[2]);
    return { lch: [num(p[0]), num(p[1], 0.4), hue], alpha: p[3] ? num(p[3]) : 1 };
  }
  return null;
}
function must(input) {
  const c = parse(input);
  if (!c || c.lch.some(Number.isNaN)) throw new Error(`Cannot parse colour: ${input}`);
  return c;
}

const r = (n, d) => String(+n.toFixed(d));
function fmt({ lch, alpha = 1 }) {
  const [L, C, h] = clampLch(lch);
  const a = alpha < 1 ? ` / ${r(alpha * 100, 1)}%` : "";
  return `oklch(${r(L, 3)} ${r(C, 3)} ${r(h, 2)}${a})`;
}

function toHex(c) {
  const ch = oklabToLin(lchToLab(clampLch(c.lch))).map((v) => Math.round(Math.min(1, Math.max(0, toGam(Math.min(1, Math.max(0, v))))) * 255));
  if (c.alpha < 1) ch.push(Math.round(c.alpha * 255));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}

// ---------- contrast ----------
const linOf = (c) => oklabToLin(lchToLab(clampLch(c.lch))).map((v) => Math.min(1, Math.max(0, v)));
// Flatten a translucent colour onto an opaque backdrop.
function over(top, bottom) {
  if (top.alpha >= 1) return top;
  const a = linOf(top).map(toGam), b = linOf(bottom).map(toGam);
  const mixed = a.map((v, i) => v * top.alpha + b[i] * (1 - top.alpha));
  return { lch: labToLch(linToOklab(mixed.map(toLin))), alpha: 1 };
}
function luminance(c) {
  const [R, G, B] = linOf(c);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- CSS helpers ----------
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^()]*\)/g;
const splitComments = (css) => css.split(/(\/\*[\s\S]*?\*\/)/);
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

function convertCss(css) {
  let count = 0;
  const out = splitComments(css).map((chunk) => {
    if (chunk.startsWith("/*")) return chunk;
    return chunk.replace(COLOR_RE, (lit) => {
      const c = parse(lit);
      if (!c || c.lch.some(Number.isNaN)) return lit;
      count++;
      return fmt(c);
    });
  });
  return { css: out.join(""), count };
}

// Innermost { } blocks: enough for :root, .dark and @theme, which never nest.
function blocks(css) {
  const found = { root: {}, dark: {}, theme: {} };
  for (const m of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].split(";").pop().trim();
    const names = sel.split(",").map((x) => x.trim());
    const target = sel.startsWith("@theme") ? found.theme
      : names.includes(":root") ? found.root
      : names.includes(".dark") ? found.dark : null;
    if (!target) continue;
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) target[d[1].slice(2)] = d[2].trim();
  }
  return found;
}

function check(css) {
  const { root, dark, theme } = blocks(css);
  const errors = [], warnings = [], notes = [];
  const lookup = (name, mode) => (mode === "dark" && dark[name] !== undefined ? dark[name] : root[name]);
  const resolve = (name, mode, depth = 0) => {
    let v = lookup(name, mode);
    if (v === undefined || depth > 8) return null;
    const ref = v.match(/^var\(\s*--([\w-]+)\s*(?:,[^)]*)?\)$/);
    return ref ? resolve(ref[1], mode, depth + 1) : parse(v);
  };

  if (!Object.keys(root).length) errors.push("no :root block found");
  if (!Object.keys(dark).length) errors.push("no .dark block found");
  if (!Object.keys(theme).length) errors.push("no @theme inline block found");
  if (root.radius === undefined) errors.push("--radius is missing from :root");
  for (const name of REQUIRED) {
    if (root[name] === undefined) errors.push(`:root is missing --${name}`);
    if (dark[name] === undefined) errors.push(`.dark is missing --${name}`);
    if (theme[`color-${name}`] === undefined) errors.push(`@theme inline is missing --color-${name}`);
  }

  // Every var() used in @theme must exist.
  for (const [key, value] of Object.entries(theme)) {
    for (const ref of value.matchAll(/var\(\s*--([\w-]+)/g)) {
      const name = ref[1];
      if (root[name] === undefined && theme[name] === undefined && !/^font-/.test(name)) {
        errors.push(`@theme --${key} references undefined --${name}`);
      }
    }
  }

  // Custom tokens: bound to a utility, and present in dark mode.
  const isColor = (name) => resolve(name, "light") !== null;
  const bound = new Set(Object.values(theme).flatMap((v) => [...v.matchAll(/var\(\s*--([\w-]+)/g)].map((x) => x[1])));
  for (const name of Object.keys(root)) {
    if (REQUIRED.includes(name) || name === "radius") continue;
    if (!bound.has(name)) warnings.push(`--${name} is not exposed in @theme inline (no Tailwind utility)`);
    if (isColor(name) && dark[name] === undefined) notes.push(`--${name} has no .dark value (fine if it is a static primitive)`);
  }
  for (const name of Object.keys(dark)) {
    if (root[name] === undefined) warnings.push(`--${name} is defined in .dark but not in :root`);
  }

  // Contrast for every <name> / <name>-foreground pair, plus body text.
  for (const mode of ["light", "dark"]) {
    const bg = resolve("background", mode);
    const names = new Set([...Object.keys(root), ...Object.keys(dark)]);
    const pairs = [...names].filter((n) => names.has(`${n}-foreground`)).map((n) => [n, `${n}-foreground`]);
    pairs.push(["background", "foreground"], ["background", "muted-foreground"]);
    for (const [fill, text] of pairs) {
      let a = resolve(fill, mode), b = resolve(text, mode);
      if (!a || !b) continue;
      if (bg && bg.alpha >= 1) { a = over(a, bg); b = over(b, a); }
      const ratio = contrast(a, b);
      if (ratio < 4.5) warnings.push(`${mode}: --${text} on --${fill} is ${ratio.toFixed(2)}:1 (needs 4.5:1)`);
    }
    // Fills have to be visible against the page.
    for (const fill of ["primary", "destructive"]) {
      const c = resolve(fill, mode);
      if (!c || !bg) continue;
      const ratio = contrast(over(c, bg), bg);
      if (ratio < 3) notes.push(`${mode}: --${fill} against --background is ${ratio.toFixed(2)}:1 (under 3:1, may be hard to see)`);
    }
  }

  const legacyFormat = (stripComments(css).match(COLOR_RE) || []).length;
  if (legacyFormat) notes.push(`${legacyFormat} colour literal(s) are not oklch(); run "convert" to normalise`);
  return { errors, warnings, notes };
}

// ---------- CLI ----------
const [cmd, ...args] = process.argv.slice(2);
try {
  switch (cmd) {
    case "to-oklch":
      for (const a of args) console.log(`${a} -> ${fmt(must(a))}`);
      break;
    case "to-hex":
      for (const a of args) console.log(`${a} -> ${toHex(must(a))}`);
      break;
    case "contrast":
      console.log(contrast(must(args[0]), must(args[1])).toFixed(2));
      break;
    case "fg": {
      const bg = must(args[0]);
      const light = must("oklch(0.985 0 0)"), darkText = must("oklch(0.145 0 0)");
      const cl = contrast(bg, light), cd = contrast(bg, darkText);
      // Prefer light text on saturated fills once it clears 4.5:1; it reads as more "branded".
      const pick = cl >= 4.5 || cl >= cd ? light : darkText;
      console.log(fmt(pick));
      console.error(`contrast ${(pick === light ? cl : cd).toFixed(2)}:1 (light text ${cl.toFixed(2)}, dark text ${cd.toFixed(2)})`);
      break;
    }
    case "shade": {
      const c = must(args[0]);
      const L = parseFloat(args[1]);
      if (!(L >= 0 && L <= 1)) throw new Error("usage: shade <color> <L between 0 and 1>");
      console.log(fmt({ lch: [L, c.lch[1], c.lch[2]], alpha: c.alpha }));
      break;
    }
    case "mix": {
      const a = must(args[0]), b = must(args[1]), t = parseFloat(args[2]) / 100;
      const la = lchToLab(a.lch), lb = lchToLab(b.lch);
      console.log(fmt({ lch: labToLch(la.map((v, i) => v + (lb[i] - v) * t)), alpha: a.alpha + (b.alpha - a.alpha) * t }));
      break;
    }
    case "convert": {
      const { css, count } = convertCss(readFileSync(args[0], "utf8"));
      writeFileSync(args[0], css);
      console.log(`converted ${count} colour literal(s) to oklch in ${args[0]}`);
      break;
    }
    case "check": {
      const { errors, warnings, notes } = check(readFileSync(args[0], "utf8"));
      for (const e of errors) console.log(`ERROR  ${e}`);
      for (const w of warnings) console.log(`WARN   ${w}`);
      for (const n of notes) console.log(`note   ${n}`);
      console.log(`${errors.length} error(s), ${warnings.length} warning(s), ${notes.length} note(s)`);
      process.exit(errors.length ? 1 : 0);
    }
    default:
      console.log("usage: color.mjs <to-oklch|to-hex|contrast|fg|shade|mix|convert|check> ...  (see header of this file)");
      process.exit(cmd ? 1 : 0);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
