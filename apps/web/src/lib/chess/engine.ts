export const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export type ChessColor = "w" | "b";

export interface ChessState {
  board: string[];
  turn: ChessColor;
  castle: string;
  ep: number;
  half: number;
  full: number;
}

export interface ChessMove {
  from: number;
  to: number;
  piece: string;
  capture: string;
  promo?: string;
  flag?: "double" | "ep" | "K" | "Q";
}

export interface PlayedMove {
  san: string;
  uci: string;
  from: number;
  to: number;
  capture: string;
  piece: string;
}

export interface GameOutcome {
  result: "1-0" | "0-1" | "1/2-1/2";
  reason: string;
}

export const TIME_CONTROLS: ReadonlyArray<{
  id: string;
  label: string;
  baseMs: number | null;
  incMs: number;
}> = [
  { id: "none", label: "No clock", baseMs: null, incMs: 0 },
  { id: "5", label: "5 min", baseMs: 300_000, incMs: 0 },
  { id: "10", label: "10 min", baseMs: 600_000, incMs: 0 },
  { id: "15+10", label: "15 | 10", baseMs: 900_000, incMs: 10_000 },
];

const FILES = "abcdefgh";
const KNIGHT_DELTAS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]] as const;
const KING_DELTAS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]] as const;
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;

export const squareName = (sq: number): string =>
  FILES[sq & 7]! + String(8 - (sq >> 3));

export const squareIndex = (name: string): number =>
  (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]!);

export const pieceColor = (p: string): ChessColor | null =>
  p ? (p === p.toUpperCase() ? "w" : "b") : null;

const onBoard = (r: number, f: number): boolean =>
  r >= 0 && r < 8 && f >= 0 && f < 8;

export function parseFen(fenStr: string): ChessState {
  const [placement = "", turn = "w", castle = "-", ep = "-", half = "0", full = "1"] =
    fenStr.trim().split(/\s+/);
  const board: string[] = [];
  for (const ch of placement.replace(/\//g, "")) {
    if (/\d/.test(ch)) {
      for (let i = 0; i < Number(ch); i++) board.push("");
    } else {
      board.push(ch);
    }
  }
  return {
    board,
    turn: turn === "b" ? "b" : "w",
    castle: !castle || castle === "-" ? "" : castle,
    ep: !ep || ep === "-" ? -1 : squareIndex(ep),
    half: Number(half) || 0,
    full: Number(full) || 1,
  };
}

export function toFen(s: ChessState): string {
  let out = "";
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = s.board[r * 8 + f];
      if (!p) {
        empty++;
      } else {
        if (empty) {
          out += String(empty);
          empty = 0;
        }
        out += p;
      }
    }
    if (empty) out += String(empty);
    if (r < 7) out += "/";
  }
  return `${out} ${s.turn} ${s.castle || "-"} ${s.ep < 0 ? "-" : squareName(s.ep)} ${s.half} ${s.full}`;
}

function isAttacked(b: string[], sq: number, by: ChessColor): boolean {
  const r = sq >> 3;
  const f = sq & 7;
  const w = by === "w";
  const pr = r + (w ? 1 : -1);
  const pawn = w ? "P" : "p";
  for (const df of [-1, 1]) {
    const ff = f + df;
    if (onBoard(pr, ff) && b[pr * 8 + ff] === pawn) return true;
  }
  const N = w ? "N" : "n";
  const K = w ? "K" : "k";
  const R = w ? "R" : "r";
  const B = w ? "B" : "b";
  const Q = w ? "Q" : "q";
  for (const [dr, df] of KNIGHT_DELTAS) {
    const rr = r + dr;
    const ff = f + df;
    if (onBoard(rr, ff) && b[rr * 8 + ff] === N) return true;
  }
  for (const [dr, df] of KING_DELTAS) {
    const rr = r + dr;
    const ff = f + df;
    if (onBoard(rr, ff) && b[rr * 8 + ff] === K) return true;
  }
  for (const [dr, df] of ROOK_DIRS) {
    let rr = r + dr;
    let ff = f + df;
    while (onBoard(rr, ff)) {
      const p = b[rr * 8 + ff];
      if (p) {
        if (p === R || p === Q) return true;
        break;
      }
      rr += dr;
      ff += df;
    }
  }
  for (const [dr, df] of BISHOP_DIRS) {
    let rr = r + dr;
    let ff = f + df;
    while (onBoard(rr, ff)) {
      const p = b[rr * 8 + ff];
      if (p) {
        if (p === B || p === Q) return true;
        break;
      }
      rr += dr;
      ff += df;
    }
  }
  return false;
}

const kingSquare = (b: string[], c: ChessColor): number =>
  b.indexOf(c === "w" ? "K" : "k");

function pseudoMoves(s: ChessState): ChessMove[] {
  const moves: ChessMove[] = [];
  const b = s.board;
  const c = s.turn;
  const them: ChessColor = c === "w" ? "b" : "w";

  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq];
    if (!p || pieceColor(p) !== c) continue;
    const r = sq >> 3;
    const f = sq & 7;
    const t = p.toLowerCase();

    const add = (to: number, flag?: ChessMove["flag"]) => {
      const capture = flag === "ep" ? (c === "w" ? "p" : "P") : (b[to] ?? "");
      if (t === "p" && ((to >> 3) === 0 || (to >> 3) === 7)) {
        for (const promo of ["q", "r", "b", "n"]) {
          moves.push({ from: sq, to, piece: p, capture, promo, flag });
        }
      } else {
        moves.push({ from: sq, to, piece: p, capture, flag });
      }
    };

    if (t === "p") {
      const d = c === "w" ? -1 : 1;
      const start = c === "w" ? 6 : 1;
      const r1 = r + d;
      if (onBoard(r1, f) && !b[r1 * 8 + f]) {
        add(r1 * 8 + f);
        if (r === start && !b[(r + 2 * d) * 8 + f]) {
          add((r + 2 * d) * 8 + f, "double");
        }
      }
      for (const df of [-1, 1]) {
        const ff = f + df;
        if (!onBoard(r1, ff)) continue;
        const to = r1 * 8 + ff;
        if (b[to] && pieceColor(b[to]!) === them) {
          add(to);
        } else if (to === s.ep && !b[to]) {
          add(to, "ep");
        }
      }
    } else if (t === "n" || t === "k") {
      const deltas = t === "n" ? KNIGHT_DELTAS : KING_DELTAS;
      for (const [dr, df] of deltas) {
        const rr = r + dr;
        const ff = f + df;
        if (!onBoard(rr, ff)) continue;
        const to = rr * 8 + ff;
        if (!b[to] || pieceColor(b[to]!) === them) add(to);
      }
      if (t === "k") {
        const base = c === "w" ? 56 : 0;
        const K = c === "w" ? "K" : "k";
        const Q = c === "w" ? "Q" : "q";
        const Rk = c === "w" ? "R" : "r";
        if (sq === base + 4 && !isAttacked(b, sq, them)) {
          if (
            s.castle.includes(K) &&
            !b[base + 5] &&
            !b[base + 6] &&
            b[base + 7] === Rk &&
            !isAttacked(b, base + 5, them) &&
            !isAttacked(b, base + 6, them)
          ) {
            add(base + 6, "K");
          }
          if (
            s.castle.includes(Q) &&
            !b[base + 3] &&
            !b[base + 2] &&
            !b[base + 1] &&
            b[base] === Rk &&
            !isAttacked(b, base + 3, them) &&
            !isAttacked(b, base + 2, them)
          ) {
            add(base + 2, "Q");
          }
        }
      }
    } else {
      const dirs = t === "r" ? ROOK_DIRS : t === "b" ? BISHOP_DIRS : KING_DELTAS;
      for (const [dr, df] of dirs) {
        let rr = r + dr;
        let ff = f + df;
        while (onBoard(rr, ff)) {
          const to = rr * 8 + ff;
          if (b[to]) {
            if (pieceColor(b[to]!) === them) add(to);
            break;
          }
          add(to);
          rr += dr;
          ff += df;
        }
      }
    }
  }
  return moves;
}

export function makeMove(s: ChessState, m: ChessMove): ChessState {
  const b = s.board.slice();
  const c = s.turn;
  b[m.to] = m.promo ? (c === "w" ? m.promo.toUpperCase() : m.promo) : m.piece;
  b[m.from] = "";
  if (m.flag === "ep") b[m.to + (c === "w" ? 8 : -8)] = "";
  if (m.flag === "K" || m.flag === "Q") {
    const base = c === "w" ? 56 : 0;
    const [fromR, toR] = m.flag === "K" ? [base + 7, base + 5] : [base, base + 3];
    b[toR] = b[fromR]!;
    b[fromR] = "";
  }
  let cs = s.castle;
  const strip = (q: number) => {
    if (q === 60) cs = cs.replace(/[KQ]/g, "");
    if (q === 4) cs = cs.replace(/[kq]/g, "");
    if (q === 63) cs = cs.replace("K", "");
    if (q === 56) cs = cs.replace("Q", "");
    if (q === 7) cs = cs.replace("k", "");
    if (q === 0) cs = cs.replace("q", "");
  };
  strip(m.from);
  strip(m.to);
  return {
    board: b,
    turn: c === "w" ? "b" : "w",
    castle: cs,
    ep: m.flag === "double" ? (m.from + m.to) / 2 : -1,
    half: m.piece.toLowerCase() === "p" || m.capture ? 0 : s.half + 1,
    full: s.full + (c === "b" ? 1 : 0),
  };
}

export function legalMoves(s: ChessState): ChessMove[] {
  return pseudoMoves(s).filter((m) => {
    const n = makeMove(s, m);
    return !isAttacked(n.board, kingSquare(n.board, s.turn), n.turn);
  });
}

export const inCheck = (s: ChessState): boolean =>
  isAttacked(s.board, kingSquare(s.board, s.turn), s.turn === "w" ? "b" : "w");

export const moveToUci = (m: ChessMove): string =>
  squareName(m.from) + squareName(m.to) + (m.promo ?? "");

export function moveToSan(s: ChessState, m: ChessMove, allLegal: ChessMove[]): string {
  let out: string;
  if (m.flag === "K") out = "O-O";
  else if (m.flag === "Q") out = "O-O-O";
  else {
    const t = m.piece.toLowerCase();
    const capt = Boolean(m.capture);
    if (t === "p") {
      out = (capt ? `${FILES[m.from & 7]}x` : "") + squareName(m.to) + (m.promo ? `=${m.promo.toUpperCase()}` : "");
    } else {
      const amb = allLegal.filter((x) => x.piece === m.piece && x.to === m.to && x.from !== m.from);
      let d = "";
      if (amb.length) {
        const sf = amb.some((x) => (x.from & 7) === (m.from & 7));
        const sr = amb.some((x) => (x.from >> 3) === (m.from >> 3));
        d = !sf ? FILES[m.from & 7]! : !sr ? String(8 - (m.from >> 3)) : squareName(m.from);
      }
      out = m.piece.toUpperCase() + d + (capt ? "x" : "") + squareName(m.to);
    }
  }
  const next = makeMove(s, m);
  if (inCheck(next)) out += legalMoves(next).length ? "+" : "#";
  return out;
}

const repetitionKey = (s: ChessState): string =>
  toFen(s).split(" ").slice(0, 4).join(" ");

function isInsufficientMaterial(b: string[]): boolean {
  const nonKings = b.filter((x) => x && x.toLowerCase() !== "k");
  if (!nonKings.length) return true;
  if (nonKings.length === 1 && /[nbNB]/.test(nonKings[0]!)) return true;
  if (nonKings.every((x) => x.toLowerCase() === "b")) {
    const colors = new Set<number>();
    b.forEach((x, i) => {
      if (x && x.toLowerCase() === "b") colors.add(((i >> 3) + (i & 7)) % 2);
    });
    return colors.size === 1;
  }
  return false;
}

export function playMoves(moves: readonly string[], startFen = START_FEN) {
  let state = parseFen(startFen);
  const history: PlayedMove[] = [];
  const reps: Record<string, number> = { [repetitionKey(state)]: 1 };

  for (const u of moves) {
    const legal = legalMoves(state);
    const move = legal.find((x) => moveToUci(x) === u);
    if (!move) break;
    history.push({
      san: moveToSan(state, move, legal),
      uci: u,
      from: move.from,
      to: move.to,
      capture: move.capture,
      piece: move.piece,
    });
    state = makeMove(state, move);
    const k = repetitionKey(state);
    reps[k] = (reps[k] ?? 0) + 1;
  }

  const legal = legalMoves(state);
  const check = inCheck(state);
  const rep = reps[repetitionKey(state)] ?? 0;
  let over: GameOutcome | null = null;
  if (!legal.length) {
    over = check
      ? { result: state.turn === "w" ? "0-1" : "1-0", reason: "Checkmate" }
      : { result: "1/2-1/2", reason: "Stalemate" };
  } else if (state.half >= 100) {
    over = { result: "1/2-1/2", reason: "50-move rule" };
  } else if (isInsufficientMaterial(state.board)) {
    over = { result: "1/2-1/2", reason: "Insufficient material" };
  } else if (rep >= 3) {
    over = { result: "1/2-1/2", reason: "Threefold repetition" };
  }

  return { state, history, legal, check, over };
}
