import type { Metadata } from "next";
import { BlockPuzzleGame } from "@/src/features/block-puzzle";
import { siteConfig } from "@/src/config/site";

export const metadata: Metadata = {
  title: "블록 퍼즐 (Block Puzzle)",
  description:
    "설치 없이 브라우저에서 즐기는 무료 블록 퍼즐. 8×8 판에 블록을 놓아 가로줄과 세로줄을 지우고 콤보에 도전하세요.",
  alternates: {
    canonical: "/games/block-puzzle",
  },
  openGraph: {
    title: `블록 퍼즐 | ${siteConfig.koreanName}`,
    description: "시간 제한 없이 즐기는 8×8 블록 퍼즐 게임.",
    url: "/games/block-puzzle",
    images: [{ url: "/og.png", width: 1536, height: 1024 }],
  },
  keywords: ["블록 퍼즐", "Block Puzzle", "무료 게임", "브라우저 게임", "퍼즐 게임"],
};

export default function BlockPuzzleRoute() {
  return <BlockPuzzleGame />;
}
