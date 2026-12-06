/**
 * Milliseconds per row at each level (index 0 unused). Level 1 is deliberately
 * relaxed, then speed ramps up smoothly towards level 15.
 */
const GRAVITY_TABLE = [
  800, // placeholder for level 0
  800,
  720,
  630,
  550,
  470,
  380,
  300,
  220,
  160,
  120,
  100,
  90,
  80,
  75,
  70,
];

export function gravityInterval(level) {
  if (level <= 0) return GRAVITY_TABLE[1];
  if (level < GRAVITY_TABLE.length) return GRAVITY_TABLE[level];
  return Math.max(35, 70 - (level - GRAVITY_TABLE.length + 1) * 3);
}

export function levelFromLines(lines) {
  return Math.floor(lines / 10) + 1;
}
