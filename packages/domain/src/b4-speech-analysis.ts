// B4 on-device speech signal analysis. Deterministic DSP only: no model, no network, no storage.
// Measures acoustic properties (pitch, intensity, timing, formants). These are engineering
// measurements, not a qualified pronunciation, accent or proficiency score.
export type Samples = Float32Array | readonly number[];

export const ANALYSIS_LIMITS = Object.freeze({maxSeconds: 20, minSeconds: 0.25, sampleRate: 16000});

export function toFloat32(x: Samples): Float32Array {return x instanceof Float32Array ? x : Float32Array.from(x);}

export function resampleLinear(x: Samples, from: number, to: number): Float32Array {
  if (!(from > 0) || !(to > 0)) throw RangeError("Invalid sample rate");
  const input = toFloat32(x);
  if (from === to) return input.slice();
  const n = Math.max(1, Math.floor(input.length * to / from)), out = new Float32Array(n), ratio = from / to;
  for (let i = 0; i < n; i++) {const p = i * ratio, j = Math.floor(p), f = p - j; const a = input[j] ?? 0, b = input[j + 1] ?? a; out[i] = a + (b - a) * f;}
  return out;
}

export function rms(x: Samples, start = 0, end = x.length): number {
  let s = 0; const n = Math.max(0, end - start); if (!n) return 0;
  for (let i = start; i < end; i++) {const v = x[i]; s += v * v;}
  return Math.sqrt(s / n);
}

/** YIN fundamental frequency estimator (de Cheveigné & Kawahara 2002). Returns null for unvoiced frames. */
export function yinPitch(frame: Samples, sampleRate: number, fmin = 60, fmax = 500, threshold = 0.35): number | null {
  const tauMin = Math.max(2, Math.floor(sampleRate / fmax)), tauMax = Math.floor(sampleRate / fmin);
  const w = frame.length - tauMax - 1;
  if (w < tauMax / 2 || w <= 8) return null;
  const d = new Float64Array(tauMax + 2);
  for (let tau = 1; tau <= tauMax + 1; tau++) {let s = 0; for (let j = 0; j < w; j++) {const diff = frame[j] - frame[j + tau]; s += diff * diff;} d[tau] = s;}
  const cmnd = new Float64Array(tauMax + 2); cmnd[0] = 1; let running = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) {running += d[tau]; cmnd[tau] = running > 0 ? d[tau] * tau / running : 1;}
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < threshold) {while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++; tau = t; break;}
  }
  if (tau < 0) return null;
  // Voicing decision: normalised autocorrelation at the candidate period must show clear periodicity.
  let xy = 0, xx = 0, yy = 0; for (let j = 0; j < w; j++) {const p = frame[j], q = frame[j + tau]; xy += p * q; xx += p * p; yy += q * q;}
  if (!(xx > 0 && yy > 0) || xy / Math.sqrt(xx * yy) < 0.5) return null;
  const a = cmnd[tau - 1], b = cmnd[tau], c = cmnd[tau + 1], den = a + c - 2 * b;
  const refined = den !== 0 ? tau + (a - c) / (2 * den) : tau;
  const f0 = sampleRate / refined;
  return f0 >= fmin && f0 <= fmax && Number.isFinite(f0) ? f0 : null;
}

export type Track = {hopSeconds: number; times: number[]; f0: (number | null)[]; db: number[]; speech: boolean[]};

export function analyseTrack(x: Samples, sampleRate: number, frameSeconds = 0.04, hopSeconds = 0.01): Track {
  const size = Math.round(frameSeconds * sampleRate), hop = Math.round(hopSeconds * sampleRate);
  const times: number[] = [], f0: (number | null)[] = [], db: number[] = [];
  const data = toFloat32(x);
  for (let start = 0; start + size <= data.length; start += hop) {
    const frame = data.subarray(start, start + size), level = rms(frame);
    times.push((start + size / 2) / sampleRate);
    db.push(20 * Math.log10(level + 1e-9));
    f0.push(level > 1e-4 ? yinPitch(frame, sampleRate) : null);
  }
  const peak = db.length ? Math.max(...db) : -180;
  // Speech activity: within 30 dB of the loudest frame, above an absolute floor, and (B4-DEF-004) at least
  // 6 dB above the recording's own noise floor (10th percentile frame level), so that room noise is not
  // counted as speech once a quiet recording has been normalised.
  // Applied only when the recording has a distinct floor (continuous voicing has none).
  const tenth = db.length >= 20 ? [...db].sort((a, b) => a - b)[Math.floor(db.length * 0.1)] : -180;
  const noiseFloor = peak - tenth >= 12 ? tenth : -180;
  const speech = db.map(v => v > peak - 30 && v > -60 && v > noiseFloor + 6);
  for (let i = 0; i < f0.length; i++) if (!speech[i]) f0[i] = null;
  // Remove isolated octave errors: a voiced frame more than 7 semitones from both neighbours' median.
  for (let i = 1; i + 1 < f0.length; i++) {
    const v = f0[i], p = f0[i - 1], n = f0[i + 1];
    if (v && p && n && Math.abs(12 * Math.log2(v / p)) > 7 && Math.abs(12 * Math.log2(v / n)) > 7) f0[i] = null;
  }
  return {hopSeconds, times, f0, db, speech};
}

const median = (v: number[]) => {if (!v.length) return NaN; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;};
const quantile = (v: number[], q: number) => {if (!v.length) return NaN; const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))];};

export type Pause = {startSeconds: number; endSeconds: number};
export type ProsodyProfile = {
  durationSeconds: number; speechSeconds: number; voicedRatio: number;
  medianF0Hz: number | null; rangeSemitones: number | null;
  finalMovementSemitones: number | null; finalContour: "rise" | "fall" | "level" | "unknown";
  contour: {t: number; semitones: number}[]; pauses: Pause[]; syllableRate: number | null; intensityRangeDb: number;
};

export function prosodyProfile(x: Samples, sampleRate: number): ProsodyProfile {
  const durationSeconds = x.length / sampleRate;
  const tr = analyseTrack(x, sampleRate);
  const speechIdx = tr.speech.map((s, i) => s ? i : -1).filter(i => i >= 0);
  const first = speechIdx[0] ?? 0, last = speechIdx[speechIdx.length - 1] ?? -1;
  const voiced = tr.f0.map((v, i) => v ? {i, v} : null).filter((v): v is {i: number; v: number} => !!v);
  const med = median(voiced.map(v => v.v));
  const contour = Number.isFinite(med) ? voiced.map(({i, v}) => ({t: tr.times[i], semitones: 12 * Math.log2(v / med)})) : [];
  const st = contour.map(c => c.semitones);
  let finalMovement: number | null = null, finalContour: ProsodyProfile["finalContour"] = "unknown";
  if (contour.length >= 10) {
    const n = contour.length, tail = st.slice(Math.floor(n * 0.8)), body = st.slice(Math.floor(n * 0.4), Math.floor(n * 0.8));
    finalMovement = median(tail) - median(body);
    finalContour = finalMovement > 1.5 ? "rise" : finalMovement < -1.5 ? "fall" : "level";
  }
  // Pauses: silent stretches of at least 200 ms between speech frames.
  const pauses: Pause[] = []; let silentStart = -1;
  for (let i = first; i <= last; i++) {
    if (!tr.speech[i]) {if (silentStart < 0) silentStart = i;}
    else if (silentStart >= 0) {const len = (i - silentStart) * tr.hopSeconds; if (len >= 0.2) pauses.push({startSeconds: tr.times[silentStart], endSeconds: tr.times[i]}); silentStart = -1;}
  }
  const speechSeconds = speechIdx.length * tr.hopSeconds;
  // Syllable nuclei: voiced intensity peaks at least 2 dB above surrounding dips (after 5-frame smoothing).
  const sm = tr.db.map((_, i) => {let s = 0, c = 0; for (let k = -2; k <= 2; k++) {const v = tr.db[i + k]; if (v !== undefined) {s += v; c++;}} return s / c;});
  let peaks = 0, lastPeak = -100, valley = Infinity;
  for (let i = 1; i + 1 < sm.length; i++) {
    valley = Math.min(valley, sm[i]);
    if (tr.speech[i] && tr.f0[i] && sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && sm[i] - valley >= 2 && i - lastPeak >= 8) {peaks++; lastPeak = i; valley = sm[i];}
  }
  const speechDb = speechIdx.map(i => tr.db[i]);
  return {
    durationSeconds, speechSeconds, voicedRatio: speechIdx.length ? voiced.length / speechIdx.length : 0,
    medianF0Hz: Number.isFinite(med) ? med : null,
    rangeSemitones: st.length >= 5 ? quantile(st, 0.9) - quantile(st, 0.1) : null,
    finalMovementSemitones: finalMovement, finalContour, contour, pauses,
    syllableRate: speechSeconds >= 0.25 && peaks ? peaks / speechSeconds : null,
    intensityRangeDb: speechDb.length ? quantile(speechDb, 0.95) - quantile(speechDb, 0.05) : 0,
  };
}

function resampleSeries(v: number[], n: number, exact = false): number[] {
  if (!exact && v.length <= n) return v.slice();
  if (!v.length) return [];
  return Array.from({length: n}, (_, i) => v[Math.round(i * (v.length - 1) / (n - 1))]);
}

/** Dynamic time warping between two semitone contours; returns aligned pairs. */
export function dtwAlign(a: number[], b: number[]): {distance: number; pairs: [number, number][]} {
  const n = a.length, m = b.length; if (!n || !m) return {distance: NaN, pairs: []};
  const D = Array.from({length: n + 1}, () => new Float64Array(m + 1).fill(Infinity)); D[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.abs(a[i - 1] - b[j - 1]) + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]);
  const pairs: [number, number][] = []; let i = n, j = m;
  while (i > 0 && j > 0) {pairs.push([i - 1, j - 1]); const d = D[i - 1][j - 1], u = D[i - 1][j], l = D[i][j - 1]; if (d <= u && d <= l) {i--; j--;} else if (u < l) i--; else j--;}
  pairs.reverse();
  return {distance: D[n][m] / pairs.length, pairs};
}

export function pearson(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length); if (n < 3) return NaN;
  let mx = 0, my = 0; for (let i = 0; i < n; i++) {mx += x[i]; my += y[i];} mx /= n; my /= n;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) {const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b;}
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
}

export type ProsodyComparison = {
  contourCorrelation: number | null; meanDeviationSemitones: number | null; finalContourMatch: boolean | null;
  rateRatio: number | null; extraPauses: number; notes: string[];
};

export function compareProsody(learner: ProsodyProfile, reference: ProsodyProfile): ProsodyComparison {
  const notes: string[] = [];
  const a = resampleSeries(learner.contour.map(c => c.semitones), 120), b = resampleSeries(reference.contour.map(c => c.semitones), 120);
  let corr: number | null = null, dev: number | null = null;
  if (a.length >= 10 && b.length >= 10) {
    // Shape: Pearson correlation on linearly time-normalised contours (DTW would hide opposite movements).
    // Deviation: mean absolute semitone distance along the DTW path (tolerates timing differences).
    const {distance} = dtwAlign(a, b), n = 60;
    const r = pearson(resampleSeries(a, n, true), resampleSeries(b, n, true));
    corr = Number.isFinite(r) ? r : null; dev = Number.isFinite(distance) ? distance : null;
  } else notes.push("Too little voiced speech to compare the melody.");
  const finalContourMatch = learner.finalContour === "unknown" || reference.finalContour === "unknown" ? null : learner.finalContour === reference.finalContour;
  if (finalContourMatch === false) notes.push("The reference ends with a " + reference.finalContour + "; your recording ends with a " + learner.finalContour + ".");
  const rateRatio = learner.syllableRate && reference.syllableRate ? learner.syllableRate / reference.syllableRate : null;
  if (rateRatio !== null && rateRatio < 0.7) notes.push("Your pace is noticeably slower than the reference.");
  if (rateRatio !== null && rateRatio > 1.4) notes.push("Your pace is noticeably faster than the reference.");
  const extraPauses = Math.max(0, learner.pauses.length - reference.pauses.length);
  if (extraPauses) notes.push("You paused " + extraPauses + " more time" + (extraPauses > 1 ? "s" : "") + " than the reference.");
  if (corr !== null && corr >= 0.6) notes.push("Your pitch movement follows the reference shape.");
  else if (corr !== null) notes.push("Your pitch movement differs from the reference shape.");
  return {contourCorrelation: corr, meanDeviationSemitones: dev, finalContourMatch, rateRatio, extraPauses, notes};
}

// ---------- Articulation: spectrum and formants ----------

export function fftMagnitudes(frame: Samples): Float32Array {
  let n = 1; while (n < frame.length) n <<= 1;
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < frame.length; i++) re[i] = frame[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / Math.max(1, frame.length - 1)));
  for (let i = 1, j = 0; i < n; i++) {let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) {[re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]];}}
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) {
      const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
      re[i + k + len / 2] = re[i + k] - ar; im[i + k + len / 2] = im[i + k] - ai; re[i + k] += ar; im[i + k] += ai;
      const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;}}
  }
  const out = new Float32Array(n / 2); for (let i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]); return out;
}

export function spectrogram(x: Samples, sampleRate: number, size = 512, hop = 160, maxHz = 5000): {frames: Float32Array[]; binHz: number; hopSeconds: number} {
  const data = toFloat32(x), frames: Float32Array[] = [], binHz = sampleRate / size, bins = Math.min(size / 2, Math.ceil(maxHz / binHz));
  for (let s = 0; s + size <= data.length; s += hop) {const m = fftMagnitudes(data.subarray(s, s + size)); const f = new Float32Array(bins); for (let i = 0; i < bins; i++) f[i] = 20 * Math.log10(m[i] + 1e-9); frames.push(f);}
  return {frames, binHz, hopSeconds: hop / sampleRate};
}

/** Autocorrelation LPC with Levinson-Durbin recursion. Returns [1, a1..ap]. */
export function lpc(frame: Samples, order: number): Float64Array | null {
  const n = frame.length; if (n <= order) return null;
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) {const pre = frame[i] - 0.97 * (i ? frame[i - 1] : 0); x[i] = pre * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (n - 1)));}
  const r = new Float64Array(order + 1); for (let k = 0; k <= order; k++) {let s = 0; for (let i = k; i < n; i++) s += x[i] * x[i - k]; r[k] = s;}
  if (!(r[0] > 0)) return null;
  r[0] *= 1 + 1e-9;
  const a = new Float64Array(order + 1); a[0] = 1; let e = r[0];
  for (let i = 1; i <= order; i++) {
    let acc = r[i]; for (let j = 1; j < i; j++) acc += a[j] * r[i - j];
    const k = -acc / e; const prev = a.slice();
    for (let j = 1; j < i; j++) a[j] = prev[j] + k * prev[i - j];
    a[i] = k; e *= 1 - k * k; if (!(e > 0)) return null;
  }
  return a;
}

/** Durand–Kerner roots of the monic polynomial z^p + a1 z^(p-1) + ... + ap. */
export function polynomialRoots(a: Float64Array): {re: number; im: number}[] {
  const p = a.length - 1; if (p < 1) return [];
  let re = Array.from({length: p}, (_, k) => 0.9 * Math.cos(2 * Math.PI * k / p + 0.4)), im = Array.from({length: p}, (_, k) => 0.9 * Math.sin(2 * Math.PI * k / p + 0.4));
  const evalP = (zr: number, zi: number) => {let vr = 1, vi = 0; for (let k = 1; k <= p; k++) {const t = vr * zr - vi * zi + a[k]; vi = vr * zi + vi * zr; vr = t;} return [vr, vi];};
  for (let iter = 0; iter < 500; iter++) {
    let delta = 0; const nr = re.slice(), ni = im.slice();
    for (let i = 0; i < p; i++) {
      let [numr, numi] = evalP(re[i], im[i]); let dr = 1, di = 0;
      for (let j = 0; j < p; j++) if (j !== i) {const xr = re[i] - re[j], xi = im[i] - im[j]; const t = dr * xr - di * xi; di = dr * xi + di * xr; dr = t;}
      const den = dr * dr + di * di || 1e-30; const qr = (numr * dr + numi * di) / den, qi = (numi * dr - numr * di) / den;
      nr[i] = re[i] - qr; ni[i] = im[i] - qi; delta = Math.max(delta, Math.hypot(qr, qi));
    }
    re = nr; im = ni; if (delta < 1e-12) break;
  }
  return re.map((r, i) => ({re: r, im: im[i]}));
}

export function frameFormants(frame: Samples, sampleRate: number): {f1: number; f2: number; f3: number | null} | null {
  // Praat-style analysis: 5 formants below a ~5.5 kHz ceiling, so resample to 11 kHz and use order 12.
  const target = 11025, x = sampleRate > target ? resampleLinear(frame, sampleRate, target) : toFloat32(frame), sr = Math.min(sampleRate, target);
  const a = lpc(x, 12); if (!a) return null;
  sampleRate = sr;
  const candidates = polynomialRoots(a).filter(z => z.im > 0).map(z => ({f: Math.atan2(z.im, z.re) * sampleRate / (2 * Math.PI), bw: -Math.log(Math.hypot(z.re, z.im)) * sampleRate / Math.PI}))
    .filter(c => c.f > 150 && c.f < sampleRate / 2 - 200 && c.bw > 0 && c.bw < 500).sort((x, y) => x.f - y.f);
  if (candidates.length < 2) return null;
  return {f1: candidates[0].f, f2: candidates[1].f, f3: candidates[2]?.f ?? null};
}

export type VowelPoint = {t: number; f1: number; f2: number};
/** Formant track over steady voiced frames; median F1/F2 summarises the vowel space position. */
export function formantTrack(x: Samples, sampleRate: number): {points: VowelPoint[]; medianF1: number | null; medianF2: number | null} {
  const tr = analyseTrack(x, sampleRate, 0.03, 0.01), size = Math.round(0.03 * sampleRate), hop = Math.round(0.01 * sampleRate), data = toFloat32(x);
  const points: VowelPoint[] = [];
  for (let k = 0; k < tr.f0.length; k++) {
    if (!tr.f0[k]) continue;
    const f = frameFormants(data.subarray(k * hop, k * hop + size), sampleRate);
    if (f && f.f1 < 1200 && f.f2 > f.f1 && f.f2 < 3500) points.push({t: tr.times[k], f1: f.f1, f2: f.f2});
  }
  return {points, medianF1: points.length ? median(points.map(p => p.f1)) : null, medianF2: points.length ? median(points.map(p => p.f2)) : null};
}

// ---------- Pronunciation (ASR intelligibility) ----------

const SCRIPT_CHARS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
export function comparisonUnits(text: string, lang: string): {units: string[]; unit: "word" | "char"} {
  const clean = text.normalize("NFC").toLocaleLowerCase(lang).replace(/[\p{P}\p{S}]+/gu, " ").replace(/\s+/gu, " ").trim();
  if (lang === "zh" || lang === "ja" || SCRIPT_CHARS.test(clean) && !/\s/u.test(clean)) return {units: [...clean.replace(/\s/gu, "")], unit: "char"};
  return {units: clean ? clean.split(" ") : [], unit: "word"};
}
export type AlignedUnit = {op: "match" | "substitute" | "delete" | "insert" | "diacritic"; expected?: string; heard?: string};
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "");
export function alignTranscript(expected: string, heard: string, lang: string): {unit: "word" | "char"; aligned: AlignedUnit[]; errorRate: number | null; charErrorRate?: number | null; intelligibility: number | null} {
  const e = comparisonUnits(expected, lang), h = comparisonUnits(heard, lang), a = e.units, b = h.units;
  const n = a.length, m = b.length;
  if (!n) return {unit: e.unit, aligned: [], errorRate: null, intelligibility: null};
  const cost = (x: string, y: string) => x === y ? 0 : fold(x) === fold(y) ? 0.5 : 1;
  const D = Array.from({length: n + 1}, (_, i) => Array.from({length: m + 1}, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + cost(a[i - 1], b[j - 1]));
  const aligned: AlignedUnit[] = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + cost(a[i - 1], b[j - 1])) {const c = cost(a[i - 1], b[j - 1]); aligned.push({op: c === 0 ? "match" : c === 0.5 ? "diacritic" : "substitute", expected: a[i - 1], heard: b[j - 1]}); i--; j--;}
    else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {aligned.push({op: "delete", expected: a[i - 1]}); i--;}
    else {aligned.push({op: "insert", heard: b[j - 1]}); j--;}
  }
  aligned.reverse();
  const errors = aligned.filter(x => x.op !== "match").length;
  const errorRate = errors / n;
  // Intelligibility uses the space-insensitive character error rate, so segmentation differences
  // ("buon giorno" vs "Buongiorno") are not counted as wrong words.
  const cer = characterErrorRate(expected, heard, lang);
  return {unit: e.unit, aligned, errorRate, charErrorRate: cer, intelligibility: cer === null ? null : Math.max(0, 1 - cer)};
}

export function characterErrorRate(expected: string, heard: string, lang: string): number | null {
  const a = [...comparisonUnits(expected, lang).units.join("")], b = [...comparisonUnits(heard, lang).units.join("")];
  if (!a.length) return null;
  let prev = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur;}
  return prev[b.length] / a.length;
}

/** Detects recogniser hallucination loops (the same 1-4 unit pattern repeated at least four times in a row). */
export function isDegenerateTranscript(text: string): boolean {
  const t = text.normalize("NFC").replace(/\s+/gu, " ").trim();
  if (/(.{1,12}?)(?:\s*\1){3,}/u.test(t.replace(/\s/gu, "")) && t.replace(/\s/gu, "").length >= 8) return true;
  const w = t.split(" ");
  for (let size = 1; size <= 3; size++) for (let i = 0; i + size * 4 <= w.length; i++) {
    const pat = w.slice(i, i + size).join(" "); let k = 1;
    while (w.slice(i + k * size, i + (k + 1) * size).join(" ") === pat) k++;
    if (k >= 4) return true;
  }
  return false;
}

// ---------- WAV helpers ----------

export function encodeWav(x: Samples, sampleRate: number): Uint8Array {
  const n = x.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o: number, s: string) => {for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));};
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), true);
  return new Uint8Array(buf);
}

export function decodeWav(bytes: Uint8Array): {samples: Float32Array; sampleRate: number} {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") throw Error("Not a WAV file");
  let o = 12, channels = 1, sampleRate = 0, bits = 16, format = 1;
  while (o + 8 <= bytes.length) {
    const id = tag(o), len = v.getUint32(o + 4, true);
    if (id === "fmt ") {format = v.getUint16(o + 8, true); channels = v.getUint16(o + 10, true); sampleRate = v.getUint32(o + 12, true); bits = v.getUint16(o + 22, true);}
    if (id === "data") {
      if (format !== 1 || bits !== 16) throw Error("Only PCM16 WAV is supported");
      const end = Math.min(bytes.length, o + 8 + (len === 0xffffffff || len === 0 ? bytes.length : len));
      const frames = Math.floor((end - o - 8) / (2 * channels)), out = new Float32Array(frames);
      for (let i = 0; i < frames; i++) {let s = 0; for (let c = 0; c < channels; c++) s += v.getInt16(o + 8 + (i * channels + c) * 2, true); out[i] = s / channels / 32768;}
      return {samples: out, sampleRate};
    }
    o += 8 + len + (len & 1);
  }
  throw Error("WAV data chunk missing");
}

/** Source-filter vowel synthesiser used for deterministic tests and browser self-checks. */
export function synthVowel(opts: {sampleRate: number; seconds: number; f0Start: number; f0End?: number; formants: number[]; bandwidths?: number[]; amplitude?: number}): Float32Array {
  const {sampleRate: sr, seconds, f0Start, f0End = f0Start, formants, amplitude = 0.4} = opts;
  const bw = opts.bandwidths ?? formants.map((_, i) => 60 + 30 * i);
  const n = Math.round(sr * seconds), src = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {const f0 = f0Start + (f0End - f0Start) * i / n; phase += f0 / sr; if (phase >= 1) {phase -= 1; src[i] = 1;}}
  // Glottal spectral tilt (about -12 dB/octave) via two leaky integrators, as in natural voicing.
  for (let pass = 0; pass < 2; pass++) {let prev = 0; for (let i = 0; i < n; i++) {prev = src[i] + 0.97 * prev; src[i] = prev;} let mean = 0; for (const v of src) mean += v; mean /= n; for (let i = 0; i < n; i++) src[i] -= mean;}
  let y: Float32Array = src;
  for (let k = 0; k < formants.length; k++) {
    const r = Math.exp(-Math.PI * bw[k] / sr), th = 2 * Math.PI * formants[k] / sr, b1 = 2 * r * Math.cos(th), b2 = -r * r, g = 1 - b1 - b2;
    const out = new Float32Array(n); let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) {const v = g * y[i] + b1 * y1 + b2 * y2; out[i] = v; y2 = y1; y1 = v;}
    y = out;
  }
  let peak = 0; for (const v of y) peak = Math.max(peak, Math.abs(v));
  const fade = Math.round(0.01 * sr);
  for (let i = 0; i < n; i++) {const env = Math.min(1, i / fade, (n - 1 - i) / fade); y[i] = peak ? y[i] / peak * amplitude * env : 0;}
  return y;
}

/** Reference vowel targets (adult averages, Peterson & Barney 1952 style) for the articulation chart. */
export const VOWEL_LANDMARKS = Object.freeze([
  {symbol: "i", f1: 280, f2: 2250, description: "close front"},
  {symbol: "e", f1: 400, f2: 2000, description: "close-mid front"},
  {symbol: "ɛ", f1: 550, f2: 1800, description: "open-mid front"},
  {symbol: "a", f1: 750, f2: 1300, description: "open central"},
  {symbol: "ɔ", f1: 570, f2: 850, description: "open-mid back"},
  {symbol: "o", f1: 420, f2: 800, description: "close-mid back"},
  {symbol: "u", f1: 300, f2: 750, description: "close back"},
]);

export function nearestVowel(f1: number, f2: number): {symbol: string; description: string} {
  let best = VOWEL_LANDMARKS[0], d = Infinity;
  for (const v of VOWEL_LANDMARKS) {const dist = Math.hypot(Math.log(f1 / v.f1), Math.log(f2 / v.f2)); if (dist < d) {d = dist; best = v;}}
  return {symbol: best.symbol, description: best.description};
}

// ---------- B4-DEF-004: capture diagnosis and level normalisation ----------
export type CaptureDiagnosis = {state: "no-signal" | "too-quiet" | "ok"; peakDb: number; noiseDb: number; snrDb: number; seconds: number};
/** Classifies a captured recording before analysis or recognition. "no-signal" means the microphone
 * delivered digital silence (muted, wrong input device, or an audio graph that never ran);
 * "too-quiet" means speech, if any, is too close to the noise floor to analyse even after gain. */
export function diagnoseCapture(x: Samples, sampleRate: number): CaptureDiagnosis {
  const data = toFloat32(x), seconds = data.length / sampleRate, size = Math.max(1, Math.round(0.02 * sampleRate));
  const frames: number[] = [];
  for (let s = 0; s + size <= data.length; s += size) frames.push(20 * Math.log10(rms(data, s, s + size) + 1e-12));
  let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
  const peakDb = 20 * Math.log10(peak + 1e-12);
  if (!frames.length || peak < 1e-5) return {state: "no-signal", peakDb, noiseDb: peakDb, snrDb: 0, seconds};
  const sorted = [...frames].sort((a, b) => a - b);
  const noiseDb = sorted[Math.floor(sorted.length * 0.1)], loudDb = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  const snrDb = loudDb - noiseDb;
  return {state: snrDb < 10 || loudDb < -80 ? "too-quiet" : "ok", peakDb, noiseDb, snrDb, seconds};
}
/** Scales a recording so its peak is at -3 dBFS when it contains a clear signal above the noise floor.
 * Quiet microphones (no automatic gain) previously fell below the -60 dBFS speech floor, so speech was
 * reported as absent. Gain is capped at +60 dB and never applied to digital silence or pure noise. */
export function normaliseLevel(x: Samples, sampleRate: number): Float32Array {
  const data = toFloat32(x).slice(), d = diagnoseCapture(data, sampleRate);
  if (d.state !== "ok" || d.peakDb >= -3) return data;
  const gain = Math.min(1000, 10 ** ((-3 - d.peakDb) / 20));
  for (let i = 0; i < data.length; i++) data[i] *= gain;
  return data;
}
