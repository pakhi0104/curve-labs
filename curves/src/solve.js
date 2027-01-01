// Finds the one missing value in: result = fn(...inputs)
// values: [...inputs, result] with exactly one NaN. guess: its usual value (gives the sign).
export function solve(fn, values, guess = 1) {
  const i = values.findIndex(Number.isNaN);
  if (i === values.length - 1) return fn(...values.slice(0, -1));
  const target = values[values.length - 1];
  const err = x => fn(...values.slice(0, -1).map((v, k) => (k === i ? x : v))) - target;

  const first = guess < 0 ? -1 : 1;
  for (const sign of [first, -first]) {
    let a = sign * 1e-9, ea = err(a);
    for (let p = -8.99; p <= 9; p += 0.01) {
      const b = sign * 10 ** p, eb = err(b);
      if (ea * eb <= 0) {
        let lo = a, hi = b, elo = ea;
        for (let n = 0; n < 80; n++) {
          const mid = (lo + hi) / 2, em = err(mid);
          if (elo * em <= 0) hi = mid;
          else { lo = mid; elo = em; }
        }
        const x = (lo + hi) / 2;
        if (Math.abs(err(x)) <= 1e-6 * Math.max(1, Math.abs(target))) return x;
      }
      a = b; ea = eb;
    }
  }
  return NaN; // no valid answer
}