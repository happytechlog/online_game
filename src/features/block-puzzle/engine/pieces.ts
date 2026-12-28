import type { Piece, PieceFamily } from "./types.ts";

interface FamilyDefinition {
  family: PieceFamily;
  weight: number;
  shapes: readonly string[];
}

// Rows are separated by "/". Order is stable because piece ids depend on it.
const FAMILY_DEFINITIONS: readonly FamilyDefinition[] = [
  { family: "single", weight: 2, shapes: ["#"] },
  { family: "line2", weight: 4, shapes: ["##", "#/#"] },
  { family: "line3", weight: 6, shapes: ["###", "#/#/#"] },
  { family: "line4", weight: 6, shapes: ["####", "#/#/#/#"] },
  { family: "line5", weight: 4, shapes: ["#####", "#/#/#/#/#"] },
  { family: "corner3", weight: 6, shapes: ["##/#.", "##/.#", "#./##", ".#/##"] },
  { family: "square2", weight: 6, shapes: ["##/##"] },
  {
    family: "l4",
    weight: 8,
    shapes: [
      "#./#./##",
      "###/#..",
      "##/.#/.#",
      "..#/###",
      ".#/.#/##",
      "#../###",
      "##/#./#.",
      "###/..#",
    ],
  },
  {
    family: "t4",
    weight: 6,
    shapes: ["###/.#.", ".#./###", "#./##/#.", ".#/##/.#"],
  },
  {
    family: "s4",
    weight: 5,
    shapes: [".##/##.", "##./.##", "#./##/.#", ".#/##/#."],
  },
  {
    family: "corner5",
    weight: 4,
    shapes: ["###/#../#..", "###/..#/..#", "#../#../###", "..#/..#/###"],
  },
  { family: "rect6", weight: 4, shapes: ["###/###", "##/##/##"] },
  { family: "square3", weight: 3, shapes: ["###/###/###"] },
];

function parsePiece(family: PieceFamily, shape: string, index: number): Piece {
  const rows = shape.split("/");
  return {
    id: `${family}-${index}`,
    family,
    cells: rows.flatMap((line, row) =>
      [...line].flatMap((mark, column) =>
        mark === "#" ? [{ row, column }] : [],
      ),
    ),
    width: rows[0].length,
    height: rows.length,
  };
}

export interface PieceGroup {
  family: PieceFamily;
  weight: number;
  pieces: readonly Piece[];
}

export const PIECE_GROUPS: readonly PieceGroup[] = FAMILY_DEFINITIONS.map(
  ({ family, weight, shapes }) => ({
    family,
    weight,
    pieces: shapes.map((shape, index) => parsePiece(family, shape, index)),
  }),
);

export const PIECES: readonly Piece[] = PIECE_GROUPS.flatMap(
  (group) => group.pieces,
);

export const PIECE_FAMILIES: readonly PieceFamily[] = PIECE_GROUPS.map(
  (group) => group.family,
);

const PIECES_BY_ID: ReadonlyMap<string, Piece> = new Map(
  PIECES.map((piece) => [piece.id, piece]),
);

export function getPiece(id: string): Piece | undefined {
  return PIECES_BY_ID.get(id);
}
