import { notFound } from "next/navigation";
import { CollectionList } from "@/components/CollectionList";
import { getTheme, getThemeArtworks, themes } from "@/content/exhibition";
import { RopeCollection } from "@/components/RopeCollection";

export function generateStaticParams() { return themes.map((theme) => ({ slug: theme.slug })); }

export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = getTheme(slug);
  if (!theme) notFound();
  const items = getThemeArtworks(slug);
  return <><RopeCollection theme={theme} items={items} /><div className="collection-list-view"><CollectionList theme={theme} items={items} /></div></>;
}
