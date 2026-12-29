import type { Metadata } from "next";
import { siteConfig } from "@/src/config/site";
import { LaneRunnerGame } from "@/src/features/lane-runner";

export const metadata: Metadata = {
  title: "도시 러너 (City Runner)",
  description:
    "설치 없이 브라우저에서 즐기는 무료 3D 러너. 차선을 바꾸고, 뛰고, 숙여서 장애물을 피하세요.",
  alternates: { canonical: "/games/lane-runner" },
  openGraph: {
    title: `도시 러너 | ${siteConfig.koreanName}`,
    description: "차선을 바꾸고 뛰고 숙이며 도시를 달리는 3D 러너 게임.",
    url: "/games/lane-runner",
    images: [{ url: "/og.png", width: 1536, height: 1024 }],
  },
  keywords: ["도시 러너", "City Runner", "3D 러너", "무료 게임", "브라우저 게임"],
};

export default function LaneRunnerRoute() {
  return <LaneRunnerGame />;
}
