"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { Heart } from "lucide-react";

import { castClubVote } from "@/app/actions/clubs";
import {
  clubDetailActionButtonClass,
  clubDetailActionIconClass,
  clubDetailActionLabelClass,
} from "@/components/club-detail-action-styles";

interface ClubVoteButtonProps {
  clubId: string;
  /** null while the session is still loading; the server action decides then. */
  isLoggedIn: boolean | null;
  didVoteToday: boolean;
  onVoted: () => void;
  className?: string;
}

export function ClubVoteButton({
  clubId,
  isLoggedIn,
  didVoteToday,
  onVoted,
  className = "",
}: ClubVoteButtonProps) {
  const locale = useLocale();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVote = async () => {
    if (isLoggedIn === false) {
      router.push(`/${locale}/login`);
      return;
    }

    setIsSubmitting(true);
    const result = await castClubVote(clubId);
    setIsSubmitting(false);

    if (!result.success) {
      if (result.error === "AUTH_REQUIRED") {
        router.push(`/${locale}/login`);
        return;
      }

      if (result.error === "ALREADY_VOTED_TODAY") {
        onVoted();
        alert(locale === "ko" ? "이 동호회에는 오늘 이미 투표했어요." : "You already voted for this club today.");
        return;
      }

      if (result.error === "DAILY_LIMIT_REACHED") {
        alert(locale === "ko" ? "오늘 사용할 수 있는 3표를 모두 사용했어요." : "You already used all 3 votes for today.");
        return;
      }

      alert(
        locale === "ko"
          ? "투표 처리 중 문제가 발생했어요. 잠시 후 다시 시도해주세요."
          : "Something went wrong while casting your vote. Please try again."
      );
      return;
    }

    onVoted();
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleVote}
      disabled={didVoteToday || isSubmitting}
      className={`${clubDetailActionButtonClass} transition-all ${
        didVoteToday || isSubmitting
          ? "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
          : "bg-rose-100 text-zinc-900 hover:bg-rose-200"
      } ${className}`}
    >
      <Heart
        className={`${clubDetailActionIconClass} ${
          didVoteToday || isSubmitting ? "" : "fill-rose-500 text-rose-500"
        }`}
      />
      <span className={clubDetailActionLabelClass}>
        {isSubmitting
          ? "..."
          : didVoteToday
          ? locale === "ko"
            ? "오늘 투표 완료"
            : "Voted today"
          : locale === "ko"
          ? "응원 투표"
          : "Vote"}
      </span>
    </button>
  );
}
