import { getPublicClubById } from "@/lib/public-clubs";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import ClubCardClient from "./page.client";

export const revalidate = 1800;

// Render on first visit, then serve from cache.
export function generateStaticParams() {
  return [];
}

export default async function ClubCardPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const club = await getPublicClubById(id);

  if (!club) {
    notFound();
  }

  return <ClubCardClient club={club} />;
}
