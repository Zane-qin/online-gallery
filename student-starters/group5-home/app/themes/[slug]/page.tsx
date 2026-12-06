import { notFound } from "next/navigation";
import { themes } from "@/content/exhibition";

export function generateStaticParams() {
  return themes.map((theme) => ({ slug: theme.slug }));
}

export default async function ThemeSlotPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = themes.find((item) => item.slug === slug);
  if (!theme) notFound();
  return <main className="group5-theme-slot"><h1>{theme.title}<span>{theme.subtitle}</span></h1><div className="theme-slot-space" aria-label={`${theme.title}主题预留位置`} /></main>;
}
