export type GameStatus = "available" | "coming-soon";

export interface GameCatalogItem {
  id: "othello" | "2048" | "sudoku" | "minesweeper" | "geo-benchmark" | "tetris" | "block-puzzle" | "lane-runner";
  href: string;
  status: GameStatus;
  accent: string;
  icon: string;
  thumbnail: string;
  title: { ko: string; en: string };
  description: { ko: string; en: string };
  category: { ko: string; en: string };
}

export const games: readonly GameCatalogItem[] = [
  {
    id: "othello",
    href: "/games/othello",
    status: "available",
    accent: "emerald",
    icon: "●",
    thumbnail: "/images/game-thumbnails/othello.svg",
    title: { ko: "오델로", en: "Othello" },
    description: {
      ko: "한 수로 판을 뒤집는 클래식 전략 게임",
      en: "A classic strategy game where one move changes everything",
    },
    category: { ko: "보드 · 전략", en: "Board · Strategy" },
  },
  {
    id: "2048",
    href: "/games/2048",
    status: "available",
    accent: "amber",
    icon: "2048",
    thumbnail: "/images/game-thumbnails/2048.svg",
    title: { ko: "2048", en: "2048" },
    description: {
      ko: "숫자를 밀고 합쳐 2048을 만드세요",
      en: "Slide and merge tiles to reach 2048",
    },
    category: { ko: "퍼즐 · 숫자", en: "Puzzle · Numbers" },
  },
  {
    id: "tetris",
    href: "/games/tetris",
    status: "available",
    accent: "sky",
    icon: "T",
    thumbnail: "/images/game-thumbnails/tetris.svg",
    title: { ko: "테트리스", en: "Tetris" },
    description: {
      ko: "블록을 쌓고 줄을 지우는 클래식 아케이드 퍼즐",
      en: "A classic arcade puzzle of stacking blocks and clearing lines",
    },
    category: { ko: "퍼즐 · 아케이드", en: "Puzzle · Arcade" },
  },
  {
    id: "block-puzzle",
    href: "/games/block-puzzle",
    status: "available",
    accent: "violet",
    icon: "▚",
    thumbnail: "/images/game-thumbnails/block-puzzle.svg",
    title: { ko: "블록 퍼즐", en: "Block Puzzle" },
    description: {
      ko: "블록을 놓아 가로줄과 세로줄을 지우는 공간 퍼즐",
      en: "Place pieces to clear rows and columns",
    },
    category: { ko: "퍼즐 · 공간", en: "Puzzle · Spatial" },
  },
  {
    id: "lane-runner",
    href: "/games/lane-runner",
    status: "available",
    accent: "amber",
    icon: "»",
    thumbnail: "/images/game-thumbnails/lane-runner.svg",
    title: { ko: "도시 러너", en: "City Runner" },
    description: {
      ko: "차선을 바꾸고 뛰고 숙이며 도시를 달리는 3D 러너",
      en: "A 3D city run of lane changes, jumps, and slides",
    },
    category: { ko: "액션 · 3D", en: "Action · 3D" },
  },
  {
    id: "sudoku",
    href: "/games/sudoku",
    status: "available",
    accent: "violet",
    icon: "9×9",
    thumbnail: "/images/game-thumbnails/sudoku.svg",
    title: { ko: "스도쿠", en: "Sudoku" },
    description: {
      ko: "차분하게 채워 나가는 논리 퍼즐",
      en: "A calm, focused puzzle of pure logic",
    },
    category: { ko: "퍼즐 · 논리", en: "Puzzle · Logic" },
  },
  {
    id: "minesweeper",
    href: "/games/minesweeper",
    status: "available",
    accent: "sky",
    icon: "✦",
    thumbnail: "/images/game-thumbnails/minesweeper.svg",
    title: { ko: "지뢰찾기", en: "Minesweeper" },
    description: {
      ko: "숫자 단서로 안전한 칸을 찾아보세요",
      en: "Use number clues to reveal every safe tile",
    },
    category: { ko: "퍼즐 · 추리", en: "Puzzle · Deduction" },
  },
  {
    id: "geo-benchmark",
    href: "/games/geo-benchmark",
    status: "available",
    accent: "sky",
    icon: "◎",
    thumbnail: "/images/game-thumbnails/geo-benchmark.svg",
    title: { ko: "Geo 벤치마크", en: "Geo Benchmark" },
    description: { ko: "사진 다섯 장으로 테스트하는 위치 추론 능력", en: "Test visual location reasoning with five photos" },
    category: { ko: "AI · 지리", en: "AI · Geography" },
  },
] as const;

export function getGame(gameId: GameCatalogItem["id"]) {
  return games.find((game) => game.id === gameId);
}
