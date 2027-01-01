// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  castClubVote: vi.fn(),
  subscribeToClubNews: vi.fn(),
  unsubscribeFromClubNews: vi.fn(),
  loadMyVotedClubIdsToday: vi.fn(),
  loadIsClubMember: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }) }));
vi.mock("next-intl", () => ({ useLocale: () => "en", useTranslations: () => (key: string) => key }));
vi.mock("@/app/actions/clubs", () => mocks);
vi.mock("@/lib/club-personal-state", () => mocks);

import { ClubPersonalActions } from "@/components/club-personal-actions";

const vote = () => screen.getAllByRole<HTMLButtonElement>("button")[0];
const subscribe = () => screen.getAllByRole<HTMLButtonElement>("button")[1];

// The full suite saturates the CPU; the default 1s wait is too tight for it.
configure({ asyncUtilTimeout: 4000 });

describe("ClubPersonalActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadIsClubMember.mockResolvedValue(false);
  });
  afterEach(cleanup);

  it("sends logged-out visitors to login", async () => {
    mocks.loadMyVotedClubIdsToday.mockResolvedValue(null);
    render(<ClubPersonalActions clubId="c1" hasOpenChat={false} />);
    await waitFor(() => expect(subscribe().disabled).toBe(false));
    fireEvent.click(vote());
    fireEvent.click(subscribe());
    expect(mocks.push).toHaveBeenCalledTimes(2);
    expect(mocks.push).toHaveBeenCalledWith("/en/login");
    expect(mocks.castClubVote).not.toHaveBeenCalled();
  });

  it("shows existing vote and membership", async () => {
    mocks.loadMyVotedClubIdsToday.mockResolvedValue(["c1"]);
    mocks.loadIsClubMember.mockResolvedValue(true);
    render(<ClubPersonalActions clubId="c1" hasOpenChat={false} />);
    await screen.findByText("Voted today");
    expect(vote().disabled).toBe(true);
    expect(screen.getByText("Leave Team")).toBeTruthy();
  });

  it("marks the vote and membership locally after success", async () => {
    mocks.loadMyVotedClubIdsToday.mockResolvedValue([]);
    mocks.castClubVote.mockResolvedValue({ success: true });
    mocks.subscribeToClubNews.mockResolvedValue({ success: true });
    render(<ClubPersonalActions clubId="c1" hasOpenChat={false} />);
    await waitFor(() => expect(subscribe().disabled).toBe(false));
    fireEvent.click(vote());
    await screen.findByText("Voted today");
    fireEvent.click(subscribe());
    await screen.findByText("Leave Team");
  });

  it("keeps a vote cast before the initial state finished loading", async () => {
    let finish: (votes: string[]) => void = () => {};
    mocks.loadMyVotedClubIdsToday.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    mocks.castClubVote.mockResolvedValue({ success: true });
    render(<ClubPersonalActions clubId="c1" hasOpenChat={false} />);
    expect(subscribe().disabled).toBe(true);
    fireEvent.click(vote());
    await screen.findByText("Voted today");
    finish([]);
    await waitFor(() => expect(subscribe().disabled).toBe(false));
    expect(screen.getByText("Voted today")).toBeTruthy();
  });
});
