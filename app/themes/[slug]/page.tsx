import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArtworkList } from "@/components/ArtworkList";
import { PageBackLink } from "@/components/PageBackLink";
import { getThemeArtworks, themes } from "@/content/exhibition";

export function generateStaticParams() {
  return themes.map((theme) => ({ slug: theme.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const theme = themes.find((item) => item.slug === slug);
  return { title: theme ? `${theme.title} · mini鹅线上画廊` : "mini鹅线上画廊" };
}

export default async function ThemeSlotPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = themes.find((item) => item.slug === slug);
  if (!theme) notFound();
  const items = getThemeArtworks(theme.slug);
  return (
    <main className="group5-theme-slot">
      <PageBackLink />
      <h1>{theme.title}<span>{theme.subtitle}</span></h1>
      <p className="theme-slot-note">{theme.description}</p>
      <ArtworkList items={items} heading={`${theme.title}主题作品`} />
    </main>
  );
}
