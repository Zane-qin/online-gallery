import { MessageWall } from "@/components/MessageWall";
import { PageBackLink } from "@/components/PageBackLink";

export const metadata = { title: "留言 · mini鹅线上画廊" };

export default function MessagesPage() {
  return <><PageBackLink /><MessageWall /></>;
}
