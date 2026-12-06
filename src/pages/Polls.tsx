import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type PollType = "people" | "multiple-choice" | "this-or-that";

type FamilyMember = {
  id: string;
  display_name: string;
  user_id: string | null;
  role: "adult" | "teen" | "child";
};

type PollOption = {
  id: string;
  option_text: string;
};

type PollEligibleVoter = {
  family_member_id: string;
  participation_status: "pending" | "joined" | "skipped";
  responded_at: string | null;
};

type PollRecord = {
  id: string;
  question: string;
  poll_type: PollType;
  created_by: string;
  is_revealed: boolean;
  created_at: string;
  closes_at: string | null;
  archived_at: string | null;
  poll_options: PollOption[];
  poll_eligible_voters: PollEligibleVoter[];
};

type PollVote = {
  id: string;
  poll_id: string;
  option_id: string;
  voter_id: string;
  cast_by: string;
};

type VoteCountRow = {
  poll_id: string;
  vote_count: number | string;
};

type PollVoterStatus = {
  poll_id: string;
  family_member_id: string;
  has_voted: boolean;
};

function Polls() {
  const [question, setQuestion] = useState("");
  const [pollType, setPollType] = useState<PollType>("people");

  const [pollDurationHours, setPollDurationHours] = useState(24);
  const [pollDurationMinutes, setPollDurationMinutes] = useState(0);

  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);

  const [customOptions, setCustomOptions] = useState<string[]>(["", ""]);

  const [thisOrThatOptions, setThisOrThatOptions] = useState<string[]>([
    "",
    "",
  ]);

  const [eligibleVoters, setEligibleVoters] = useState<string[]>([]);

  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [createdPolls, setCreatedPolls] = useState<PollRecord[]>([]);
  const [visibleVotes, setVisibleVotes] = useState<PollVote[]>([]);

  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});

  const [voterStatuses, setVoterStatuses] = useState<PollVoterStatus[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [votingAsIds, setVotingAsIds] = useState<string[]>([]);

  const [currentVoters, setCurrentVoters] = useState<Record<string, string>>(
    {},
  );

  const [winnerRevealed, setWinnerRevealed] = useState<Record<string, boolean>>(
    {},
  );

  const [now, setNow] = useState(Date.now());

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  const [busyPollId, setBusyPollId] = useState<string | null>(null);

  const [error, setError] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [openPollId, setOpenPollId] = useState<string | null>(null);

  const membersWhoCanBeEligible = useMemo(
    () =>
      familyMembers.filter(
        (member) => member.role === "child" || Boolean(member.user_id),
      ),
    [familyMembers],
  );

  const loadPollData = useCallback(async () => {
    const [pollsResult, votesResult, countsResult, voterStatusResult] =
      await Promise.all([
        supabase
          .from("polls")
          .select(
            "id, question, poll_type, created_by, is_revealed, created_at, closes_at, archived_at, poll_options(id, option_text), poll_eligible_voters(family_member_id, participation_status, responded_at)",
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("poll_votes")
          .select("id, poll_id, option_id, voter_id, cast_by"),

        supabase.rpc("get_poll_vote_counts"),

        supabase.rpc("get_poll_voter_status"),
      ]);

    if (pollsResult.error) {
      throw pollsResult.error;
    }

    if (votesResult.error) {
      throw votesResult.error;
    }

    if (countsResult.error) {
      throw countsResult.error;
    }

    if (voterStatusResult.error) {
      throw voterStatusResult.error;
    }

    setCreatedPolls((pollsResult.data ?? []) as PollRecord[]);

    setVisibleVotes((votesResult.data ?? []) as PollVote[]);

    setVoterStatuses((voterStatusResult.data ?? []) as PollVoterStatus[]);

    const counts: Record<string, number> = {};

    ((countsResult.data ?? []) as VoteCountRow[]).forEach((row) => {
      counts[row.poll_id] = Number(row.vote_count);
    });

    setVoteCounts(counts);
  }, []);

  const loadInitialData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error("You need to be logged in to use the family polls.");
      }

      setCurrentUserId(user.id);

      const [familyResult, guardianResult] = await Promise.all([
        supabase
          .from("family_members")
          .select("id, display_name, user_id, role")
          .order("display_name", { ascending: true }),

        supabase
          .from("guardian_permissions")
          .select("child_family_member_id")
          .eq("guardian_user_id", user.id),
      ]);

      if (familyResult.error) {
        throw familyResult.error;
      }

      if (guardianResult.error) {
        throw guardianResult.error;
      }

      const members = (familyResult.data ?? []) as FamilyMember[];

      setFamilyMembers(members);

      const ownMember = members.find((member) => member.user_id === user.id);

      const childIds = (guardianResult.data ?? []).map(
        (permission) => permission.child_family_member_id as string,
      );

      const allowedVotingIds = [
        ...(ownMember ? [ownMember.id] : []),
        ...childIds,
      ];

      setVotingAsIds(Array.from(new Set(allowedVotingIds)));

      const defaultEligibleVoters = members
        .filter((member) => member.role === "child" || Boolean(member.user_id))
        .map((member) => member.id);

      setEligibleVoters(defaultEligibleVoters);

      await loadPollData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while loading the polls.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [loadPollData]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!currentUserId) {
      return;
    }

    const interval = window.setInterval(() => {
      void (async () => {
        try {
          const { error: closeError } = await supabase.rpc(
            "close_expired_polls",
          );

          if (closeError) {
            throw closeError;
          }

          await loadPollData();
        } catch (caughtError) {
          console.error("Could not refresh poll data:", caughtError);
        }
      })();
    }, 5000);

    return () => {
      window.clearInterval(interval);
    };
  }, [currentUserId, loadPollData]);

  function togglePlayer(memberId: string) {
    setSelectedPeople((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId],
    );
  }

  function toggleSelectAllPeople() {
    if (selectedPeople.length === familyMembers.length) {
      setSelectedPeople([]);
    } else {
      setSelectedPeople(familyMembers.map((member) => member.id));
    }
  }

  function toggleEligibleVoter(memberId: string) {
    setEligibleVoters((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId],
    );
  }

  function toggleAllEligibleVoters() {
    if (eligibleVoters.length === membersWhoCanBeEligible.length) {
      setEligibleVoters([]);
    } else {
      setEligibleVoters(membersWhoCanBeEligible.map((member) => member.id));
    }
  }

  function updateCustomOption(index: number, value: string) {
    setCustomOptions((previous) =>
      previous.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  function addCustomOption() {
    setCustomOptions((previous) => [...previous, ""]);
  }

  function removeCustomOption(indexToRemove: number) {
    if (customOptions.length <= 2) {
      return;
    }

    setCustomOptions((previous) =>
      previous.filter((_, index) => index !== indexToRemove),
    );
  }

  function updateThisOrThatOption(index: number, value: string) {
    setThisOrThatOptions((previous) =>
      previous.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  async function createPoll() {
    if (!currentUserId || isCreating) {
      return;
    }

    const cleanedQuestion = question.trim();

    if (!cleanedQuestion) {
      window.alert("Please enter a poll question.");
      return;
    }

    let optionTexts: string[] = [];

    if (pollType === "people") {
      optionTexts = selectedPeople
        .map(
          (memberId) =>
            familyMembers.find((member) => member.id === memberId)
              ?.display_name,
        )
        .filter((name): name is string => Boolean(name));
    }

    if (pollType === "multiple-choice") {
      optionTexts = customOptions
        .map((option) => option.trim())
        .filter(Boolean);
    }

    if (pollType === "this-or-that") {
      optionTexts = thisOrThatOptions
        .map((option) => option.trim())
        .filter(Boolean);
    }

    if (optionTexts.length < 2) {
      window.alert("Please choose or enter at least two options.");
      return;
    }

    if (eligibleVoters.length === 0) {
      window.alert("Please choose at least one person who can vote.");
      return;
    }

    try {
      setIsCreating(true);
      setError("");

      const totalDurationMinutes = pollDurationHours * 60 + pollDurationMinutes;

      if (totalDurationMinutes <= 0) {
        window.alert("Please choose a voting time longer than 0 minutes.");
        return;
      }

      const closesAt = new Date(
        Date.now() + totalDurationMinutes * 60 * 1000,
      ).toISOString();

      const { data: newPoll, error: pollError } = await supabase
        .from("polls")
        .insert({
          question: cleanedQuestion,
          poll_type: pollType,
          created_by: currentUserId,
          closes_at: closesAt,
        })
        .select("id")
        .single();

      if (pollError) {
        throw pollError;
      }

      const pollId = newPoll.id as string;

      const { error: optionError } = await supabase.from("poll_options").insert(
        optionTexts.map((optionText) => ({
          poll_id: pollId,
          option_text: optionText,
        })),
      );

      if (optionError) {
        await supabase.from("polls").delete().eq("id", pollId);

        throw optionError;
      }

      const { error: eligibleError } = await supabase
        .from("poll_eligible_voters")
        .insert(
          eligibleVoters.map((familyMemberId) => ({
            poll_id: pollId,
            family_member_id: familyMemberId,
          })),
        );

      if (eligibleError) {
        await supabase.from("polls").delete().eq("id", pollId);

        throw eligibleError;
      }

      setQuestion("");
      setPollType("people");
      setSelectedPeople([]);
      setCustomOptions(["", ""]);
      setThisOrThatOptions(["", ""]);

      setEligibleVoters(membersWhoCanBeEligible.map((member) => member.id));

      await loadPollData();

      setIsCreateOpen(false);

      setOpenPollId(pollId);
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not create the poll.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function setPollParticipation(
    pollId: string,
    familyMemberId: string,
    status: "joined" | "skipped",
  ) {
    try {
      setBusyPollId(pollId);
      setError("");

      const { error: participationError } = await supabase.rpc(
        "set_poll_participation",
        {
          p_poll_id: pollId,
          p_family_member_id: familyMemberId,
          p_status: status,
        },
      );

      if (participationError) {
        throw participationError;
      }

      await loadPollData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not update poll participation.",
      );
    } finally {
      setBusyPollId(null);
    }
  }

  async function handleVote(pollId: string, optionId: string) {
    const currentVoterId = currentVoters[pollId] ?? "";

    if (!currentUserId) {
      return;
    }

    if (!currentVoterId) {
      window.alert("Please choose who is voting first.");
      return;
    }

    if (!votingAsIds.includes(currentVoterId)) {
      window.alert("You are not allowed to vote as this person.");
      return;
    }

    try {
      setBusyPollId(pollId);
      setError("");

      const { error: voteError } = await supabase.from("poll_votes").insert({
        poll_id: pollId,
        option_id: optionId,
        voter_id: currentVoterId,
        cast_by: currentUserId,
      });

      if (voteError) {
        if (voteError.message.toLowerCase().includes("duplicate")) {
          window.alert("This person has already voted in this poll.");
          return;
        }

        throw voteError;
      }

      setCurrentVoters((previous) => ({
        ...previous,
        [pollId]: "",
      }));

      await loadPollData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not save the vote.",
      );
    } finally {
      setBusyPollId(null);
    }
  }

  async function resetPoll(pollId: string) {
    if (!currentUserId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to reset all votes for this poll?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setBusyPollId(pollId);
      setError("");

      const { error: deleteVotesError } = await supabase
        .from("poll_votes")
        .delete()
        .eq("poll_id", pollId);

      if (deleteVotesError) {
        throw deleteVotesError;
      }

      const { error: resetRevealError } = await supabase
        .from("polls")
        .update({
          is_revealed: false,
        })
        .eq("id", pollId);

      if (resetRevealError) {
        throw resetRevealError;
      }

      setWinnerRevealed((previous) => ({
        ...previous,
        [pollId]: false,
      }));

      setCurrentVoters((previous) => ({
        ...previous,
        [pollId]: "",
      }));

      await loadPollData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not reset this poll.",
      );
    } finally {
      setBusyPollId(null);
    }
  }

  async function archivePoll(pollId: string) {
    const confirmed = window.confirm(
      "Archive this poll? You can still view it later in the Poll Archive.",
    );

    if (!confirmed) {
      return;
    }

    try {
      setBusyPollId(pollId);
      setError("");

      const { error: archiveError } = await supabase.rpc("archive_poll", {
        p_poll_id: pollId,
      });

      if (archiveError) {
        throw archiveError;
      }

      await loadPollData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not archive this poll.",
      );
    } finally {
      setBusyPollId(null);
    }
  }

  async function deletePoll(pollId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this poll completely?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setBusyPollId(pollId);
      setError("");

      const { error: deleteError } = await supabase
        .from("polls")
        .delete()
        .eq("id", pollId);

      if (deleteError) {
        throw deleteError;
      }

      await loadPollData();
    } catch (caughtError) {
      console.error(caughtError);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not delete this poll.",
      );
    } finally {
      setBusyPollId(null);
    }
  }

  function getVotesForPoll(pollId: string) {
    return visibleVotes.filter((vote) => vote.poll_id === pollId);
  }

  function getWinnerInfo(poll: PollRecord) {
    const pollVotes = getVotesForPoll(poll.id);

    if (pollVotes.length === 0) {
      return {
        winners: [] as PollOption[],
        highestVotes: 0,
      };
    }

    const results = poll.poll_options.map((option) => {
      const voteCount = pollVotes.filter(
        (vote) => vote.option_id === option.id,
      ).length;

      return {
        option,
        voteCount,
      };
    });

    const highestVotes = Math.max(...results.map((result) => result.voteCount));

    const winners = results
      .filter((result) => result.voteCount === highestVotes)
      .map((result) => result.option);

    return {
      winners,
      highestVotes,
    };
  }

  function hasCurrentUserAlreadyVoted(pollId: string, voterId: string) {
    return visibleVotes.some(
      (vote) => vote.poll_id === pollId && vote.voter_id === voterId,
    );
  }

  function getAllowedVotersForPoll(poll: PollRecord) {
    const eligibleIds = poll.poll_eligible_voters.map(
      (entry) => entry.family_member_id,
    );

    return familyMembers.filter(
      (member) =>
        eligibleIds.includes(member.id) && votingAsIds.includes(member.id),
    );
  }

  useEffect(() => {
    const timers: number[] = [];

    createdPolls.forEach((poll) => {
      if (poll.is_revealed && !winnerRevealed[poll.id]) {
        const timer = window.setTimeout(() => {
          setWinnerRevealed((previous) => ({
            ...previous,
            [poll.id]: true,
          }));
        }, 2000);

        timers.push(timer);
      }
    });

    return () => {
      timers.forEach((timer) => {
        window.clearTimeout(timer);
      });
    };
  }, [createdPolls, winnerRevealed]);

  const activePolls = createdPolls.filter((poll) => poll.archived_at === null);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-5xl">🎄</div>

          <h1 className="mt-4 text-3xl font-bold text-gray-900">
            Loading family polls...
          </h1>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-green-950 via-green-900 to-green-800 px-6 py-12 text-center text-white shadow-2xl sm:px-10">
          <div className="text-5xl">🗳️</div>

          <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Christmas 2026
          </p>

          <h1 className="mt-2 text-4xl font-bold sm:text-5xl md:text-6xl">
            Family Christmas Polls
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-green-100 sm:text-lg">
            Settle the important Christmas debates. Create a question, choose
            who is taking part and let the family decide.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm font-semibold">
            <span className="rounded-full bg-white/10 px-4 py-2">
              🎄 Family votes
            </span>

            <span className="rounded-full bg-white/10 px-4 py-2">
              🤫 Secret results
            </span>

            <span className="rounded-full bg-white/10 px-4 py-2">
              🏆 Winner reveal
            </span>
          </div>
        </section>

        <section className="mx-auto -mt-5 max-w-4xl">
          <button
            type="button"
            onClick={() => setIsCreateOpen((previous) => !previous)}
            className="flex w-full items-center justify-between rounded-3xl bg-white px-6 py-5 text-left shadow-xl transition hover:shadow-2xl sm:px-8"
          >
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-800">
                Family Polls
              </p>

              <h2 className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                Create a new poll
              </h2>
            </div>

            <span className="text-2xl text-red-900">
              {isCreateOpen ? "▲" : "＋"}
            </span>
          </button>
        </section>

        {isCreateOpen && (
          <section className="mx-auto mt-5 max-w-4xl rounded-3xl bg-white p-6 shadow-xl sm:p-8 md:p-10">
            <div className="text-center">
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-800">
                Create a new poll
              </p>

              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                What should we vote on?
              </h2>

              <p className="mx-auto mt-2 max-w-xl text-gray-600">
                Create your family poll in three simple steps.
              </p>
            </div>

            <div className="mt-10">
              <div className="mb-5 flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-900 text-lg font-bold text-white">
                  1
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Ask your question
                  </h3>

                  <p className="text-sm text-gray-500">
                    What do you want everyone to decide?
                  </p>
                </div>
              </div>

              <label
                htmlFor="question"
                className="mb-2 block font-semibold text-gray-700"
              >
                Poll question
              </label>

              <input
                id="question"
                type="text"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="What Christmas film should we watch?"
                className="w-full rounded-2xl border-2 border-gray-200 bg-gray-50 px-5 py-4 text-lg outline-none transition focus:border-red-800 focus:bg-white"
              />
            </div>

            <div className="mt-12 border-t border-gray-200 pt-10">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-900 text-lg font-bold text-white">
                  2
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Choose your poll style
                  </h3>

                  <p className="text-sm text-gray-500">
                    Pick the type that suits your question.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setPollType("people")}
                  className={`rounded-2xl border-2 p-5 text-left transition hover:-translate-y-1 ${
                    pollType === "people"
                      ? "border-red-800 bg-red-50 shadow-md"
                      : "border-gray-200 bg-white hover:border-red-300"
                  }`}
                >
                  <div className="text-3xl">👨‍👩‍👧‍👦</div>

                  <h4 className="mt-3 font-bold">People</h4>

                  <p className="mt-1 text-sm text-gray-500">
                    Vote for someone in the family.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPollType("multiple-choice")}
                  className={`rounded-2xl border-2 p-5 text-left transition hover:-translate-y-1 ${
                    pollType === "multiple-choice"
                      ? "border-red-800 bg-red-50 shadow-md"
                      : "border-gray-200 bg-white hover:border-red-300"
                  }`}
                >
                  <div className="text-3xl">📋</div>

                  <h4 className="mt-3 font-bold">Multiple Choice</h4>

                  <p className="mt-1 text-sm text-gray-500">
                    Add several different choices.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPollType("this-or-that")}
                  className={`rounded-2xl border-2 p-5 text-left transition hover:-translate-y-1 ${
                    pollType === "this-or-that"
                      ? "border-red-800 bg-red-50 shadow-md"
                      : "border-gray-200 bg-white hover:border-red-300"
                  }`}
                >
                  <div className="text-3xl">⚔️</div>

                  <h4 className="mt-3 font-bold">This or That</h4>

                  <p className="mt-1 text-sm text-gray-500">
                    Put two choices head-to-head.
                  </p>
                </button>
              </div>

              {pollType === "people" && (
                <div className="mt-8 rounded-2xl bg-gray-50 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-gray-900">
                        Who can people vote for?
                      </h4>

                      <p className="mt-1 text-sm text-gray-500">
                        Tap each person you want to include.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={toggleSelectAllPeople}
                      className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-gray-100"
                    >
                      {selectedPeople.length === familyMembers.length
                        ? "Clear all"
                        : "Select all"}
                    </button>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    {familyMembers.map((member) => {
                      const isSelected = selectedPeople.includes(member.id);

                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => togglePlayer(member.id)}
                          aria-pressed={isSelected}
                          className={`rounded-full border-2 px-5 py-3 font-semibold transition ${
                            isSelected
                              ? "border-green-800 bg-green-800 text-white shadow"
                              : "border-gray-200 bg-white text-gray-700 hover:border-green-500"
                          }`}
                        >
                          {isSelected ? "✓ " : ""}
                          {member.display_name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {pollType === "multiple-choice" && (
                <div className="mt-8 rounded-2xl bg-gray-50 p-5 sm:p-6">
                  <h4 className="font-bold text-gray-900">Poll choices</h4>

                  <p className="mt-1 text-sm text-gray-500">
                    Add at least two possible answers.
                  </p>

                  <div className="mt-5 flex flex-col gap-3">
                    {customOptions.map((option, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="text"
                          value={option}
                          onChange={(event) =>
                            updateCustomOption(index, event.target.value)
                          }
                          placeholder={`Option ${index + 1}`}
                          className="min-w-0 flex-1 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 outline-none transition focus:border-red-800"
                        />

                        <button
                          type="button"
                          onClick={() => removeCustomOption(index)}
                          disabled={customOptions.length <= 2}
                          aria-label={`Remove option ${index + 1}`}
                          className="rounded-xl border border-gray-300 bg-white px-4 font-bold text-gray-500 transition hover:bg-red-50 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addCustomOption}
                    className="mt-4 rounded-full border-2 border-dashed border-green-700 px-5 py-2 font-semibold text-green-800 transition hover:bg-green-50"
                  >
                    + Add another option
                  </button>
                </div>
              )}

              {pollType === "this-or-that" && (
                <div className="mt-8 rounded-2xl bg-gray-50 p-5 sm:p-6">
                  <h4 className="text-center font-bold text-gray-900">
                    Choose your two contenders
                  </h4>

                  <div className="mt-5 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
                    <input
                      type="text"
                      value={thisOrThatOptions[0]}
                      onChange={(event) =>
                        updateThisOrThatOption(0, event.target.value)
                      }
                      placeholder="Home Alone"
                      className="rounded-xl border-2 border-gray-200 bg-white px-4 py-4 text-center outline-none transition focus:border-red-800"
                    />

                    <div className="text-center text-xl font-black text-red-900">
                      VS
                    </div>

                    <input
                      type="text"
                      value={thisOrThatOptions[1]}
                      onChange={(event) =>
                        updateThisOrThatOption(1, event.target.value)
                      }
                      placeholder="The Grinch"
                      className="rounded-xl border-2 border-gray-200 bg-white px-4 py-4 text-center outline-none transition focus:border-red-800"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-12 border-t border-gray-200 pt-10">
              <div className="mb-5 flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-900 text-lg font-bold text-white">
                  3
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Who gets a vote?
                  </h3>

                  <p className="text-sm text-gray-500">
                    Choose everyone taking part.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-gray-50 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="font-semibold text-gray-700">
                    {eligibleVoters.length} of {membersWhoCanBeEligible.length}{" "}
                    selected
                  </p>

                  <button
                    type="button"
                    onClick={toggleAllEligibleVoters}
                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-gray-100"
                  >
                    {eligibleVoters.length === membersWhoCanBeEligible.length
                      ? "Clear all"
                      : "Select all"}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  {membersWhoCanBeEligible.map((member) => {
                    const canVote = eligibleVoters.includes(member.id);

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => toggleEligibleVoter(member.id)}
                        aria-pressed={canVote}
                        className={`rounded-full border-2 px-5 py-3 font-semibold transition ${
                          canVote
                            ? "border-green-800 bg-green-800 text-white shadow"
                            : "border-gray-200 bg-white text-gray-700 hover:border-green-500"
                        }`}
                      >
                        {canVote ? "✓ " : ""}
                        {member.display_name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="mt-10 border-t border-gray-200 pt-8">
              <div className="mb-4">
                <h3 className="text-xl font-bold text-gray-900">
                  ⏰ How long should voting stay open?
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  The results will be revealed when the timer ends, even if
                  someone has not responded.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-center font-bold text-gray-700">
                    Hours
                  </label>

                  <select
                    value={pollDurationHours}
                    onChange={(event) =>
                      setPollDurationHours(Number(event.target.value))
                    }
                    className="w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-4 text-center text-lg font-bold outline-none focus:border-red-800"
                  >
                    {Array.from({ length: 73 }, (_, hour) => (
                      <option key={hour} value={hour}>
                        {hour} {hour === 1 ? "hour" : "hours"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-center font-bold text-gray-700">
                    Minutes
                  </label>

                  <select
                    value={pollDurationMinutes}
                    onChange={(event) =>
                      setPollDurationMinutes(Number(event.target.value))
                    }
                    className="w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-4 text-center text-lg font-bold outline-none focus:border-red-800"
                  >
                    {Array.from({ length: 60 }, (_, minute) => (
                      <option key={minute} value={minute}>
                        {minute} {minute === 1 ? "minute" : "minutes"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void createPoll()}
              disabled={isCreating}
              className="mt-10 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCreating ? "Creating poll..." : "🎄 Create Christmas Poll"}
            </button>
          </section>
        )}

        {activePolls.length > 0 && (
          <section className="mt-16">
            <div className="text-center">
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-green-800">
                Voting time
              </p>

              <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
                Family Polls
              </h2>

              <p className="mx-auto mt-2 max-w-xl text-gray-600">
                Vote as yourself, or as one of the children you are allowed to
                represent.
              </p>
            </div>
            <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-4">
              {activePolls.map((poll) => {
                const currentVoterId = currentVoters[poll.id] ?? "";

                const allowedVoters = getAllowedVotersForPoll(poll);

                const numberOfVotes = voteCounts[poll.id] ?? 0;

                const totalVoters = poll.poll_eligible_voters.length;

                const joinedVoterCount = poll.poll_eligible_voters.filter(
                  (entry) => entry.participation_status === "joined",
                ).length;

                const pendingVoterCount = poll.poll_eligible_voters.filter(
                  (entry) => entry.participation_status === "pending",
                ).length;

                const allVotesAreIn =
                  pendingVoterCount === 0 &&
                  joinedVoterCount > 0 &&
                  numberOfVotes >= joinedVoterCount;

                const progress =
                  joinedVoterCount === 0
                    ? 0
                    : Math.round((numberOfVotes / joinedVoterCount) * 100);
                const pollTypeLabel =
                  poll.poll_type === "people"
                    ? "People Poll"
                    : poll.poll_type === "multiple-choice"
                      ? "Multiple Choice"
                      : "This or That";

                const isCreator = poll.created_by === currentUserId;

                const isOpen = openPollId === poll.id;

                const statusesForThisPoll = voterStatuses.filter(
                  (status) => status.poll_id === poll.id,
                );

                const participationForThisPoll = poll.poll_eligible_voters;

                const pendingMembers = familyMembers.filter((member) =>
                  participationForThisPoll.some(
                    (entry) =>
                      entry.family_member_id === member.id &&
                      entry.participation_status === "pending",
                  ),
                );

                const joinedMembers = familyMembers.filter((member) =>
                  participationForThisPoll.some(
                    (entry) =>
                      entry.family_member_id === member.id &&
                      entry.participation_status === "joined",
                  ),
                );

                const skippedMembers = familyMembers.filter((member) =>
                  participationForThisPoll.some(
                    (entry) =>
                      entry.family_member_id === member.id &&
                      entry.participation_status === "skipped",
                  ),
                );

                const votedMembers = familyMembers.filter((member) =>
                  statusesForThisPoll.some(
                    (status) =>
                      status.family_member_id === member.id && status.has_voted,
                  ),
                );

                const waitingMembers = joinedMembers.filter((member) =>
                  statusesForThisPoll.some(
                    (status) =>
                      status.family_member_id === member.id &&
                      !status.has_voted,
                  ),
                );
                const hasRevealedWinner = winnerRevealed[poll.id] === true;

                const winnerInfo = getWinnerInfo(poll);

                const selectedVoterAlreadyVoted =
                  currentVoterId !== "" &&
                  hasCurrentUserAlreadyVoted(poll.id, currentVoterId);

                const selectedParticipation = poll.poll_eligible_voters.find(
                  (entry) => entry.family_member_id === currentVoterId,
                );

                const selectedParticipationStatus =
                  selectedParticipation?.participation_status ?? null;

                const timeRemainingMs = poll.closes_at
                  ? Math.max(new Date(poll.closes_at).getTime() - now, 0)
                  : null;

                const totalSecondsRemaining =
                  timeRemainingMs === null
                    ? null
                    : Math.floor(timeRemainingMs / 1000);

                const hoursRemaining =
                  totalSecondsRemaining === null
                    ? 0
                    : Math.floor(totalSecondsRemaining / 3600);

                const minutesRemaining =
                  totalSecondsRemaining === null
                    ? 0
                    : Math.floor((totalSecondsRemaining % 3600) / 60);

                const secondsRemaining =
                  totalSecondsRemaining === null
                    ? 0
                    : totalSecondsRemaining % 60;

                const timerFinished =
                  timeRemainingMs !== null && timeRemainingMs <= 0;

                return (
                  <article
                    key={poll.id}
                    className="overflow-hidden rounded-3xl bg-white shadow-xl"
                  >
                    <div className="bg-gradient-to-r from-green-950 to-green-800 p-5 text-white sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-100">
                            {pollTypeLabel}
                          </span>

                          <h3 className="mt-4 text-2xl font-bold sm:text-3xl">
                            {poll.question}
                          </h3>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {poll.is_revealed ? (
                              <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-green-950">
                                🏆 Results ready
                              </span>
                            ) : allVotesAreIn ? (
                              <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-green-950">
                                ✓ All votes are in
                              </span>
                            ) : (
                              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
                                {votedMembers.length} voted
                                {waitingMembers.length > 0 &&
                                  ` • ${waitingMembers.length} waiting`}
                                {pendingMembers.length > 0 &&
                                  ` • ${pendingMembers.length} not responded`}
                                {skippedMembers.length > 0 &&
                                  ` • ${skippedMembers.length} skipped`}
                              </span>
                            )}
                          </div>
                          {poll.closes_at && !poll.is_revealed && (
                            <div className="mt-3">
                              <span className="inline-flex rounded-full bg-amber-300 px-3 py-1 text-sm font-bold text-green-950">
                                {timerFinished
                                  ? "⏰ Time is up"
                                  : `⏰ ${hoursRemaining}h ${minutesRemaining}m ${secondsRemaining}s remaining`}
                              </span>
                            </div>
                          )}
                        </div>

                        <span className="text-3xl">🎄</span>
                      </div>

                      <div className="mt-6">
                        <div className="mb-2 flex justify-between text-sm">
                          <span>
                            {numberOfVotes} of {joinedVoterCount} joined voters
                            voted
                          </span>

                          <span>{progress}%</span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-white/20">
                          <div
                            className="h-full rounded-full bg-amber-300 transition-all duration-500"
                            style={{
                              width: `${progress}%`,
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPollId((current) =>
                              current === poll.id ? null : poll.id,
                            )
                          }
                          className="mt-5 flex w-full items-center justify-between rounded-xl bg-white/10 px-4 py-3 font-semibold text-white transition hover:bg-white/20"
                        >
                          <span>{isOpen ? "Close poll" : "Open poll"}</span>
                          <span>{isOpen ? "▲" : "▼"}</span>
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="p-6 sm:p-8">
                        <div className="mb-6 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-2xl bg-green-50 p-4">
                            <h4 className="font-bold text-green-950">
                              ✓ Voted
                            </h4>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {votedMembers.length > 0 ? (
                                votedMembers.map((member) => (
                                  <span
                                    key={member.id}
                                    className="rounded-full bg-white px-3 py-1 text-sm text-gray-700"
                                  >
                                    {member.display_name}
                                  </span>
                                ))
                              ) : (
                                <span className="text-sm text-gray-500">
                                  Nobody yet
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-2xl bg-amber-50 p-4">
                            <h4 className="font-bold text-amber-900">
                              ⏳ Joined — waiting to vote
                            </h4>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {waitingMembers.length > 0 ? (
                                waitingMembers.map((member) => (
                                  <span
                                    key={member.id}
                                    className="rounded-full bg-white px-3 py-1 text-sm text-gray-700"
                                  >
                                    {member.display_name}
                                  </span>
                                ))
                              ) : (
                                <span className="text-sm text-gray-500">
                                  Nobody waiting
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-2xl bg-blue-50 p-4">
                            <h4 className="font-bold text-blue-900">
                              ❔ Not responded
                            </h4>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {pendingMembers.length > 0 ? (
                                pendingMembers.map((member) => (
                                  <span
                                    key={member.id}
                                    className="rounded-full bg-white px-3 py-1 text-sm text-gray-700"
                                  >
                                    {member.display_name}
                                  </span>
                                ))
                              ) : (
                                <span className="text-sm text-gray-500">
                                  Everyone responded
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-2xl bg-gray-100 p-4">
                            <h4 className="font-bold text-gray-700">
                              — Skipped
                            </h4>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {skippedMembers.length > 0 ? (
                                skippedMembers.map((member) => (
                                  <span
                                    key={member.id}
                                    className="rounded-full bg-white px-3 py-1 text-sm text-gray-700"
                                  >
                                    {member.display_name}
                                  </span>
                                ))
                              ) : (
                                <span className="text-sm text-gray-500">
                                  Nobody skipped
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {!poll.is_revealed && !timerFinished && (
                          <>
                            {allowedVoters.length > 0 ? (
                              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-5">
                                <label
                                  htmlFor={`voter-${poll.id}`}
                                  className="block text-lg font-bold text-gray-900"
                                >
                                  👤 Who are you voting as?
                                </label>

                                <p className="mt-1 text-sm text-gray-600">
                                  Choose yourself, or a child you are allowed to
                                  vote for.
                                </p>

                                <select
                                  id={`voter-${poll.id}`}
                                  value={currentVoterId}
                                  onChange={(event) =>
                                    setCurrentVoters((previous) => ({
                                      ...previous,
                                      [poll.id]: event.target.value,
                                    }))
                                  }
                                  className="mt-4 block w-full rounded-xl border-2 border-amber-300 bg-white px-4 py-3 font-semibold outline-none focus:border-red-800"
                                >
                                  <option value="">Choose a person...</option>

                                  {allowedVoters.map((member) => {
                                    const alreadyVoted =
                                      hasCurrentUserAlreadyVoted(
                                        poll.id,
                                        member.id,
                                      );

                                    return (
                                      <option
                                        key={member.id}
                                        value={member.id}
                                        disabled={alreadyVoted}
                                      >
                                        {member.display_name}
                                        {alreadyVoted
                                          ? " — already voted ✓"
                                          : ""}
                                      </option>
                                    );
                                  })}
                                </select>

                                {currentVoterId &&
                                  !selectedVoterAlreadyVoted && (
                                    <div className="mt-4">
                                      {selectedParticipationStatus ===
                                        "pending" && (
                                        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                                          <p className="text-center font-semibold text-blue-950">
                                            Would you like to take part in this
                                            poll?
                                          </p>

                                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                void setPollParticipation(
                                                  poll.id,
                                                  currentVoterId,
                                                  "joined",
                                                )
                                              }
                                              disabled={busyPollId === poll.id}
                                              className="rounded-xl bg-green-800 px-4 py-3 font-bold text-white transition hover:bg-green-700 disabled:opacity-50"
                                            >
                                              ✓ Join poll
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() =>
                                                void setPollParticipation(
                                                  poll.id,
                                                  currentVoterId,
                                                  "skipped",
                                                )
                                              }
                                              disabled={busyPollId === poll.id}
                                              className="rounded-xl border-2 border-gray-300 bg-white px-4 py-3 font-bold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                                            >
                                              — Skip this poll
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {selectedParticipationStatus ===
                                        "skipped" && (
                                        <div className="rounded-2xl bg-gray-100 p-4 text-center">
                                          <p className="font-semibold text-gray-700">
                                            You chose not to take part in this
                                            poll.
                                          </p>

                                          <button
                                            type="button"
                                            onClick={() =>
                                              void setPollParticipation(
                                                poll.id,
                                                currentVoterId,
                                                "joined",
                                              )
                                            }
                                            disabled={busyPollId === poll.id}
                                            className="mt-3 rounded-full bg-green-800 px-5 py-2 font-semibold text-white disabled:opacity-50"
                                          >
                                            Join instead
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                              </div>
                            ) : (
                              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 text-center text-gray-600">
                                You do not have anyone available to vote as in
                                this poll.
                              </div>
                            )}

                            {selectedParticipationStatus === "joined" && (
                              <div className="mt-6">
                                <p className="mb-3 font-bold text-gray-700">
                                  Choose your answer:
                                </p>

                                <div className="flex flex-col gap-3">
                                  {poll.poll_options.map((option) => (
                                    <button
                                      key={option.id}
                                      type="button"
                                      onClick={() =>
                                        void handleVote(poll.id, option.id)
                                      }
                                      disabled={
                                        !currentVoterId ||
                                        selectedVoterAlreadyVoted ||
                                        busyPollId === poll.id
                                      }
                                      className="group flex items-center justify-between rounded-2xl border-2 border-gray-200 bg-white p-4 text-left font-semibold transition hover:border-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-white"
                                    >
                                      <span>{option.option_text}</span>

                                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 transition group-hover:bg-green-800 group-hover:text-white">
                                        ✓
                                      </span>
                                    </button>
                                  ))}
                                </div>

                                {!currentVoterId && (
                                  <p className="mt-3 text-center text-sm text-gray-500">
                                    ↑ Choose who you are voting as first.
                                  </p>
                                )}

                                {selectedVoterAlreadyVoted && (
                                  <p className="mt-3 text-center text-sm font-semibold text-green-800">
                                    This person has already voted in this poll.
                                  </p>
                                )}
                              </div>
                            )}
                          </>
                        )}

                        {!poll.is_revealed && timerFinished && (
                          <div className="rounded-2xl bg-amber-50 p-6 text-center">
                            <div className="text-3xl">⏰</div>

                            <h4 className="mt-2 text-xl font-bold text-gray-900">
                              Voting has closed
                            </h4>

                            <p className="mt-1 text-gray-600">
                              The results are being prepared.
                            </p>
                          </div>
                        )}

                        {poll.is_revealed && !hasRevealedWinner && (
                          <div className="py-10 text-center">
                            <div className="text-5xl">🗳️</div>

                            <h4 className="mt-4 text-2xl font-bold">
                              All votes are in!
                            </h4>

                            <p className="mt-2 text-gray-600">
                              Counting the votes...
                            </p>

                            <div className="mx-auto mt-6 flex w-fit gap-2">
                              <span className="h-3 w-3 animate-bounce rounded-full bg-red-800" />

                              <span className="h-3 w-3 animate-bounce rounded-full bg-green-800" />

                              <span className="h-3 w-3 animate-bounce rounded-full bg-amber-500" />
                            </div>
                          </div>
                        )}
                        {poll.is_revealed && hasRevealedWinner && (
                          <div>
                            {winnerInfo.winners.length === 1 ? (
                              <div className="rounded-3xl bg-gradient-to-br from-amber-50 to-yellow-100 p-8 text-center ring-2 ring-amber-300">
                                <div className="text-5xl">🏆</div>

                                <p className="mt-4 text-sm font-black uppercase tracking-[0.3em] text-amber-700">
                                  Winner
                                </p>

                                <h4 className="mt-3 text-4xl font-bold text-gray-900">
                                  {winnerInfo.winners[0].option_text}
                                </h4>

                                <p className="mt-2 text-gray-600">
                                  {winnerInfo.highestVotes}{" "}
                                  {winnerInfo.highestVotes === 1
                                    ? "vote"
                                    : "votes"}
                                </p>

                                <div className="mt-4 text-2xl">🎉 🎄 🎉</div>
                              </div>
                            ) : (
                              <div className="rounded-3xl bg-green-50 p-8 text-center ring-2 ring-green-200">
                                <div className="text-5xl">🤝</div>

                                <h4 className="mt-4 text-3xl font-bold">
                                  It's a tie!
                                </h4>

                                <div className="mt-5 flex flex-col gap-2">
                                  {winnerInfo.winners.map((winner) => (
                                    <p
                                      key={winner.id}
                                      className="text-xl font-bold"
                                    >
                                      {winner.option_text} —{" "}
                                      {winnerInfo.highestVotes}{" "}
                                      {winnerInfo.highestVotes === 1
                                        ? "vote"
                                        : "votes"}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="mt-8">
                              <h4 className="text-xl font-bold">
                                Final results
                              </h4>

                              <div className="mt-4 flex flex-col gap-4">
                                {poll.poll_options.map((option) => {
                                  const pollVotes = getVotesForPoll(poll.id);

                                  const voteCount = pollVotes.filter(
                                    (vote) => vote.option_id === option.id,
                                  ).length;

                                  const percentage =
                                    numberOfVotes === 0
                                      ? 0
                                      : Math.round(
                                          (voteCount / numberOfVotes) * 100,
                                        );

                                  return (
                                    <div
                                      key={option.id}
                                      className="rounded-2xl border border-gray-200 p-4"
                                    >
                                      <div className="flex justify-between gap-4">
                                        <span className="font-semibold">
                                          {option.option_text}
                                        </span>

                                        <span className="font-bold text-green-900">
                                          {voteCount}{" "}
                                          {voteCount === 1 ? "vote" : "votes"}
                                        </span>
                                      </div>

                                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200">
                                        <div
                                          className="h-full rounded-full bg-green-800 transition-all duration-500"
                                          style={{
                                            width: `${percentage}%`,
                                          }}
                                        />
                                      </div>

                                      <p className="mt-2 text-right text-xs text-gray-500">
                                        {percentage}%
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                        {(poll.is_revealed || isCreator) && (
                          <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-5">
                            {poll.is_revealed && (
                              <button
                                type="button"
                                onClick={() => void archivePoll(poll.id)}
                                disabled={busyPollId === poll.id}
                                className="rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                📦 Archive poll
                              </button>
                            )}

                            {isCreator && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void resetPoll(poll.id)}
                                  disabled={
                                    numberOfVotes === 0 ||
                                    busyPollId === poll.id
                                  }
                                  className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  🔄 Reset votes
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void deletePoll(poll.id)}
                                  disabled={busyPollId === poll.id}
                                  className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-800 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  🗑 Delete poll
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activePolls.length === 0 && (
          <section className="mx-auto mt-14 max-w-2xl rounded-3xl border-2 border-dashed border-green-200 bg-white/60 p-10 text-center">
            <div className="text-5xl">🎄</div>

            <h2 className="mt-4 text-2xl font-bold">No Christmas polls yet</h2>

            <p className="mt-2 text-gray-600">
              Create your first poll above and let the family voting begin.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

export default Polls;
