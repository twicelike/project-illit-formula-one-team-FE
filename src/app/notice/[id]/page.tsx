import type { Metadata } from "next";
import {
  GLOBAL_NOTICES,
  getArtistBySlug,
  getCommunityDetail,
} from "@/components/sites/weverse/community-data";
import { NoticeDetailClient } from "@/components/sites/weverse/NoticeDetailClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function resolveNotice(id: string) {
  const direct = GLOBAL_NOTICES.find((n) => n.id === id);
  if (direct) return direct;

  const match = /^notice-(.+)-welcome$/.exec(id);
  if (match) {
    const artist = getArtistBySlug(match[1]);
    if (artist) {
      const bundle = getCommunityDetail(artist.slug);
      const found = bundle.notices.find((n) => n.id === id);
      if (found) return found;
    }
  }
  return GLOBAL_NOTICES[0];
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const numericMatch = /^(?:be-)?(\d+)$/.exec(id);
  if (numericMatch) {
    return {
      title: `Official Notice & Event #${numericMatch[1]} - IllitOne`,
      description:
        "View official IllitOne community event details, remaining capacity, and claim your electronic event ticket.",
    };
  }
  const notice = resolveNotice(id);
  return {
    title: `${notice.title} - IllitOne`,
    description: notice.intro,
  };
}

export default async function NoticeDetailPage({ params }: PageProps) {
  const { id } = await params;
  const numericMatch = /^(?:be-)?(\d+)$/.exec(id);
  const initialEventId = numericMatch ? Number(numericMatch[1]) : null;
  const fallbackNotice = resolveNotice(id);

  return (
    <NoticeDetailClient
      notice={fallbackNotice}
      eventId={initialEventId}
    />
  );
}
