// Fara Transcribe (web) - logika titlova, ista kao u desktop programu.
export const DEFAULT_WEAK = "a, i, u, o, e, k, s, z, na, od, do, za, po, uz, iz, sa, ka, bez, kod, pod, pred, nad, među, kroz, preko, oko, protiv, prema, poslije, nakon, prije, zbog, radi, kraj, pored, iza, ispred, iznad, ispod, između, osim, mimo, tokom, tijekom, pri, ali, ili, pa, te, ni, niti, da, dok, jer, kad, kada, ako, iako, nego, već, no, čim, dakle, kao, što, šta, kako, gdje, gde, koji, koja, koje, koga, kojeg, kojem, čiji, li, bi, bih, bismo, biste, će, ću, ćeš, ćemo, ćete, su, sam, si, smo, ste, je, nisam, nisi, nije, nismo, niste, nisu, ne, mogu, možeš, može, možemo, možete, moram, moraš, mora, moramo, morate, moraju, treba, hoću, hoćeš, hoće, hoćemo, hoćete, se, mi, ti, ga, ju, me, ih, im, nas, vas, joj, mu, nam, vam, ovaj, ova, ovo, ovi, ove, taj, ta, to, onaj, ona, ono, onda, moj, moja, moje, moji, tvoj, tvoja, tvoje, njegov, njegova, njegovo, njen, njena, njeno, naš, naša, naše, vaš, vaša, vaše, njihov, njihova, njihovo, svoj, svoja, svoje, svaki, svaka, svako, neki, neka, neko, samo, još, baš, čak, tek, tako, ovako, vrlo, veoma, jako, tipa, recimo, mhm, hm, hmm, mm, eh, uh, um,\na, an, the, and, or, but, nor, so, if, because, as, than, that, which, who, whom, whose, when, where, while, whether, although, though, unless, until, since, once, after, before, at, by, for, from, in, into, of, off, on, onto, to, with, within, without, about, above, across, against, along, among, around, behind, below, beneath, beside, between, beyond, during, except, inside, near, outside, through, throughout, toward, towards, under, underneath, upon, via, per, despite, my, your, his, her, its, our, their, this, these, those, some, any, each, every, no, another, such, i, he, she, we, they, am, is, are, was, were, be, been, being, have, has, had, do, does, did, will, would, shall, should, can, could, may, might, must, not, gonna, wanna, gotta, i'm, i've, i'll, i'd, you're, you've, you'll, you'd, he's, she's, it's, we're, we've, we'd, they're, they've, they'll, they'd, that's, there's, here's, what's, who's, let's, don't, doesn't, didn't, can't, couldn't, won't, wouldn't, shouldn't, isn't, aren't, wasn't, weren't, haven't, hasn't, hadn't, what, how, why, just, very, really, quite, also, even, only, uh, um, uhm, hmm, mhm";

const WEAK_RE = /[,\n;]+/;

export function norm(w) { return w.replace(/[^\p{L}\p{N}_]/gu, "").toLowerCase(); }
export function endsSentence(t) { return /[.!?…]+["'”’)\]]*$/.test(t.trim()); }
export function parseWeak(text) {
  return new Set(text.split(WEAK_RE).map(norm).filter(Boolean));
}
function cleanWord(t, strip, upper) {
  let w = t.trim();
  if (strip) w = w.replace(/[^\p{L}\p{N}_\s'-]/gu, "");
  if (upper) w = w.toUpperCase();
  return w.trim();
}
export function isWeak(word, weak, minLen = 2) {
  const n = norm(word);
  if (!n) return false;
  if (/^\p{L}+$/u.test(n) && [...n].length < minLen) return true;
  return weak.has(n);
}

export function parseRules(text) {
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.includes("=")) continue;
    const i = line.indexOf("=");
    const pattern = line.slice(0, i).split(/\s+/).map(norm).filter(Boolean);
    const repl = line.slice(i + 1).trim().split(/\s+/).filter(Boolean);
    if (pattern.length && repl.length) rules.push([pattern, repl]);
  }
  rules.sort((a, b) => b[0].length - a[0].length);
  return rules;
}

export function applyRules(words, rules) {
  if (!rules.length) return words;
  const out = [];
  let i = 0;
  const n = words.length;
  while (i < n) {
    let hit = false;
    for (const [pattern, repl] of rules) {
      const L = pattern.length;
      if (i + L <= n && pattern.every((p, k) => norm(words[i + k][2]) === p)) {
        const start = words[i][0], end = words[i + L - 1][1];
        const first = words[i][2].trim(), last = words[i + L - 1][2].trim();
        const lead = first.match(/^[^\p{L}\p{N}_]*/u)[0];
        const trail = last.match(/[^\p{L}\p{N}_]*$/u)[0];
        const toks = [...repl];
        toks[0] = lead + toks[0];
        toks[toks.length - 1] += trail;
        const step = (end - start) / toks.length;
        toks.forEach((t, k) => out.push([start + k * step, start + (k + 1) * step, t]));
        i += L;
        hit = true;
        break;
      }
    }
    if (!hit) { out.push(words[i]); i++; }
  }
  return out;
}

export function groupWords(words, o) {
  const { perSegment = 3, fillGap = 0.5, weak = new Set(), minLastLen = 2,
          breakSentence = true, pauseBreak = 0, minDuration = 0 } = o;
  words = words.filter(w => w[2]);
  const n = words.length;
  const sent = words.map(w => !!w[3]);
  const naturalEnd = k => (breakSentence && sent[k]) ||
    (k + 1 < n && pauseBreak > 0 && words[k + 1][0] - words[k][1] >= pauseBreak);
  const segs = [];
  let i = 0;
  while (i < n) {
    let end = Math.min(i + perSegment, n);
    for (let k = i; k < end - 1; k++) if (naturalEnd(k)) { end = k + 1; break; }
    if (perSegment > 1) {
      while (end < n && end - i > 1 && !naturalEnd(end - 1) && isWeak(words[end - 1][2], weak, minLastLen)) end--;
      if (end - i === 1) {
        while (end < n && end - i < perSegment + 1 && !naturalEnd(end - 1) && isWeak(words[end - 1][2], weak, minLastLen)) end++;
      }
    }
    const chunk = words.slice(i, end);
    segs.push([chunk[0][0], chunk[chunk.length - 1][1], chunk.map(c => c[2]).join(" ")]);
    i = end;
  }
  for (let j = 0; j < segs.length - 1; j++) {
    const gap = segs[j + 1][0] - segs[j][1];
    if (gap > 0 && gap <= fillGap) segs[j][1] = segs[j + 1][0];
    else if (segs[j][1] > segs[j + 1][0]) segs[j][1] = Math.max(segs[j + 1][0], segs[j][0] + 0.04);
  }
  if (minDuration > 0) {
    segs.forEach((s, j) => {
      if (s[1] - s[0] < minDuration) {
        const limit = j + 1 < segs.length ? segs[j + 1][0] : s[0] + minDuration;
        s[1] = Math.max(s[1], Math.min(s[0] + minDuration, limit));
      }
    });
  }
  return segs;
}

export function dedupeRepeats(segs, minRun = 3) {
  const out = [];
  let i = 0;
  while (i < segs.length) {
    const key = norm(segs[i][2]);
    let j = i;
    while (key && j + 1 < segs.length && norm(segs[j + 1][2]) === key) j++;
    out.push(segs[i]);
    if (j - i + 1 < minRun) out.push(...segs.slice(i + 1, j + 1));
    i = j + 1;
  }
  return out;
}

export function buildSegments(rawWords, o) {
  const words = applyRules(rawWords, parseRules(o.dictionary || ""));
  const cleaned = [];
  for (const [s, e, t] of words) {
    const c = cleanWord(t, o.stripPunct, o.upper);
    if (c) cleaned.push([s, e, c, endsSentence(t)]);
  }
  let segs = groupWords(cleaned, { ...o, weak: parseWeak(o.weak) });
  if (o.dedupe) segs = dedupeRepeats(segs);
  return segs;
}

export function plainFromWords(words) {
  const lines = []; let cur = [];
  for (const w of words) {
    const t = w[2].trim();
    if (!t) continue;
    cur.push(t);
    if (endsSentence(t)) { lines.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) lines.push(cur.join(" "));
  return lines.join("\n");
}

const pad = (v, n) => String(v).padStart(n, "0");
export function fmtTime(sec, sep = ",") {
  let ms = Math.round(Math.max(0, sec) * 1000);
  const h = Math.floor(ms / 3600000); ms %= 3600000;
  const m = Math.floor(ms / 60000); ms %= 60000;
  const s = Math.floor(ms / 1000); ms %= 1000;
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)}${sep}${pad(ms, 3)}`;
}
function fmtAss(sec) {
  let cs = Math.round(Math.max(0, sec) * 100);
  const h = Math.floor(cs / 360000); cs %= 360000;
  const m = Math.floor(cs / 6000); cs %= 6000;
  const s = Math.floor(cs / 100); cs %= 100;
  return `${h}:${pad(m, 2)}:${pad(s, 2)}.${pad(cs, 2)}`;
}
export const toSrt = segs => segs.map((s, i) => `${i + 1}\n${fmtTime(s[0])} --> ${fmtTime(s[1])}\n${s[2]}\n`).join("\n");
export const toVtt = segs => "WEBVTT\n\n" + segs.map((s, i) => `${i + 1}\n${fmtTime(s[0], ".")} --> ${fmtTime(s[1], ".")}\n${s[2]}\n`).join("\n");
export const toTxt = segs => plainFromWords(segs) + "\n";
export function toAss(segs) {
  const head = "[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n" +
    "[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n" +
    "Style: Default,Arial,80,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,4,0,2,60,60,120,1\n\n" +
    "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n";
  return head + segs.map(s => `Dialogue: 0,${fmtAss(s[0])},${fmtAss(s[1])},Default,,0,0,0,,${s[2].replace(/\{/g, "(").replace(/\}/g, ")")}`).join("\n") + "\n";
}
