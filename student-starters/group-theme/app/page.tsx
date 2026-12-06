import { CollectionList } from "@/components/CollectionList";
import { RopeCollection } from "@/components/RopeCollection";
import { getTheme, getThemeArtworks } from "@/content/exhibition";

export default function Home() {
  const theme = getTheme("circumstances")!;
  const items = getThemeArtworks(theme.slug);
  return <><RopeCollection theme={theme} items={items} /><div className="collection-list-view"><CollectionList theme={theme} items={items} /></div></>;
}
