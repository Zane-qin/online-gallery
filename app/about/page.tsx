import type { Metadata } from "next";
import { AboutExhibition } from "@/components/AboutExhibition";

export const metadata: Metadata = {
  title: "关于展览 · 一只蜂鸟的穿行",
  description: "一只蜂鸟的穿行 · 青少年行动与连接艺术展——沿着四个章节，看见走向自我、他人与世界连接的多样路径。",
};

export default function AboutPage() {
  return <AboutExhibition />;
}
