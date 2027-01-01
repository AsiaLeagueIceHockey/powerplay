"use client";

import { useEffect, useState, type ReactNode } from "react";

import { ClubSubscribeButton } from "@/components/club-subscribe-button";
import { ClubVoteButton } from "@/components/club-vote-button";
import { loadIsClubMember, loadMyVotedClubIdsToday } from "@/lib/club-personal-state";

interface ClubPersonalActionsProps {
  clubId: string;
  hasOpenChat: boolean;
  /** Rendered between the vote and subscribe buttons. */
  children?: ReactNode;
}

export function ClubPersonalActions({ clubId, hasOpenChat, children }: ClubPersonalActionsProps) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [didVoteToday, setDidVoteToday] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([loadMyVotedClubIdsToday(), loadIsClubMember(clubId)]).then(([votes, member]) => {
      if (!active) return;
      setIsLoggedIn(votes !== null);
      // A vote cast while this was loading must not be undone.
      if (votes?.includes(clubId)) setDidVoteToday(true);
      setIsSubscribed(member);
    });
    return () => {
      active = false;
    };
  }, [clubId]);

  return (
    <>
      <div className={hasOpenChat ? "col-span-1" : "col-span-2"}>
        <ClubVoteButton
          clubId={clubId}
          isLoggedIn={isLoggedIn}
          didVoteToday={didVoteToday}
          onVoted={() => setDidVoteToday(true)}
        />
      </div>

      {children}

      <div className="col-span-2">
        <ClubSubscribeButton
          clubId={clubId}
          isLoggedIn={isLoggedIn}
          isSubscribed={isSubscribed}
          onSubscribedChange={setIsSubscribed}
        />
      </div>
    </>
  );
}
