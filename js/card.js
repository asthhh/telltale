// The paper card: a black frame with 5 x 5 dots inside. A dot is solid (1) or a ring (0), and both have the same centre,
// so the code never costs accuracy. Millimetres, origin at the centre of the card, y down.
export const CARD = 44, FRAME = 4, PITCH = 6.4, DOT = 2.1, HOLE = 1.05, N = 5;
export const ROLES = ['A', 'B', 'C'];
export const GAP = 6; // white margin between cards on the printed sheet and the nominal distance on the wall
export const centres = Array.from({ length: N * N }, (_, i) => [((i % N) - 2) * PITCH, (Math.floor(i / N) - 2) * PITCH]);
const CORNERS = [0, N - 1, N * N - 1, N * (N - 1)]; // clockwise from top left
const DATA = centres.map((_, i) => i).filter(i => !CORNERS.includes(i)); // 21 places

/** Bits for crack number 1..255 and role 0..2. Corners give the direction: one solid, three rings. */
export function encode(number, role) {
  const bits = Array(N * N).fill(0); bits[CORNERS[0]] = 1;
  const word = (number << 2) | role, check = crc(word); // 10 bits of data and 11 bits of check
  for (let i = 0; i < 21; i++) bits[DATA[i]] = ((word * 2048 + check) >> i) & 1;
  return bits;
}
function crc(w) { let r = w << 11; for (let i = 20; i >= 11; i--) if (r & (1 << i)) r ^= 0b101110001011 << (i - 11); return (r ^ 0b10110100101) & 2047; }
export const turn = i => (i % N) * N + (N - 1 - Math.floor(i / N)); // where dot i goes when the card turns a quarter clockwise
/** Reads bits seen in any of four directions. Returns { number, role, quarter } or null. */
export function decode(seen) {
  let b = seen;
  for (let q = 0; q < 4; q++) {
    if (b[CORNERS[0]] && !b[CORNERS[1]] && !b[CORNERS[2]] && !b[CORNERS[3]]) {
      let v = 0; for (let i = 0; i < 21; i++) v |= b[DATA[i]] << i;
      const word = v >> 11, role = word & 3, number = word >> 2;
      if (crc(word) === (v & 2047) && role < 3 && number > 0) return { number, role, quarter: q };
      return null;
    }
    b = b.map((_, i) => b[turn(i)]); // look at the card a quarter turn further
  }
  return null;
}
/** One card as SVG shapes with its centre at x, y. */
export function cardSvg(number, role, x = 0, y = 0) {
  const h = CARD / 2, k = h - FRAME, bits = encode(number, role);
  return `<g transform="translate(${x} ${y})"><path fill-rule="evenodd" d="M${-h} ${-h}h${CARD}v${CARD}h${-CARD}zM${-k} ${-k}v${2 * k}h${2 * k}v${-2 * k}z"/>` + centres.map(([a, b], i) => bits[i] ? `<circle cx="${a}" cy="${b}" r="${DOT}"/>` : `<circle cx="${a}" cy="${b}" r="${(DOT + HOLE) / 2}" fill="none" stroke="#000" stroke-width="${DOT - HOLE}"/>`).join('') + '</g>';
}
