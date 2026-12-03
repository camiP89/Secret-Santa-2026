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
};

type PollRecord = {
  id: string;
  question: string;
  poll_type: PollType;
  created_by: string;
  is_revealed: boolean;
  created_at: string;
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

function Polls() {
  const [question, setQuestion] = useState("");
  const [pollType, setPollType] = useState<PollType>("people");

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

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [votingAsIds, setVotingAsIds] = useState<string[]>([]);

  const [currentVoters, setCurrentVoters] = useState<Record<string, string>>(
    {},
  );

  const [winnerRevealed, setWinnerRevealed] = useState<Record<string, boolean>>(
    {},
  );

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  const [busyPollId, setBusyPollId] = useState<string | null>(null);

  const [error, setError] = useState("");

  const membersWhoCanBeEligible = useMemo(
    () =>
      familyMembers.filter(
        (member) => member.role === "child" || Boolean(member.user_id),
      ),
    [familyMembers],
  );

  const loadPollData = useCallback(async () => {
    const [pollsResult, votesResult, countsResult] = await Promise.all([
      supabase
        .from("polls")
        .select(
          "id, question, poll_type, created_by, is_revealed, created_at, poll_options(id, option_text), poll_eligible_voters(family_member_id)",
        )
        .order("created_at", { ascending: false }),

      supabase
        .from("poll_votes")
        .select("id, poll_id, option_id, voter_id, cast_by"),

      supabase.rpc("get_poll_vote_counts"),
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

    setCreatedPolls((pollsResult.data ?? []) as PollRecord[]);

    setVisibleVotes((votesResult.data ?? []) as PollVote[]);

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
    if (!currentUserId) {
      return;
    }

    const interval = window.setInterval(() => {
      void loadPollData().catch((caughtError) => {
        console.error("Could not refresh poll data:", caughtError);
      });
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

      const { data: newPoll, error: pollError } = await supabase
        .from("polls")
        .insert({
          question: cleanedQuestion,
          poll_type: pollType,
          created_by: currentUserId,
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

        <section className="mx-auto -mt-5 max-w-4xl rounded-3xl bg-white p-6 shadow-xl sm:p-8 md:p-10">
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

          <button
            type="button"
            onClick={() => void createPoll()}
            disabled={isCreating}
            className="mt-10 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCreating ? "Creating poll..." : "🎄 Create Christmas Poll"}
          </button>
        </section>

        {createdPolls.length > 0 && (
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

            <div className="mx-auto mt-10 flex max-w-3xl flex-col gap-8">
              {createdPolls.map((poll) => {
                const currentVoterId = currentVoters[poll.id] ?? "";

                const allowedVoters = getAllowedVotersForPoll(poll);

                const numberOfVotes = voteCounts[poll.id] ?? 0;

                const totalVoters = poll.poll_eligible_voters.length;

                const progress =
                  totalVoters === 0
                    ? 0
                    : Math.round((numberOfVotes / totalVoters) * 100);

                const pollTypeLabel =
                  poll.poll_type === "people"
                    ? "People Poll"
                    : poll.poll_type === "multiple-choice"
                      ? "Multiple Choice"
                      : "This or That";

                const isCreator = poll.created_by === currentUserId;

                const hasRevealedWinner = winnerRevealed[poll.id] === true;

                const winnerInfo = getWinnerInfo(poll);

                const selectedVoterAlreadyVoted =
                  currentVoterId !== "" &&
                  hasCurrentUserAlreadyVoted(poll.id, currentVoterId);

                return (
                  <article
                    key={poll.id}
                    className="overflow-hidden rounded-3xl bg-white shadow-xl"
                  >
                    <div className="bg-gradient-to-r from-green-950 to-green-800 p-6 text-white sm:p-8">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-green-100">
                            {pollTypeLabel}
                          </span>

                          <h3 className="mt-4 text-2xl font-bold sm:text-3xl">
                            {poll.question}
                          </h3>
                        </div>

                        <span className="text-3xl">🎄</span>
                      </div>

                      <div className="mt-6">
                        <div className="mb-2 flex justify-between text-sm">
                          <span>
                            {numberOfVotes} of {totalVoters} voted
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
                      </div>
                    </div>

                    <div className="p-6 sm:p-8">
                      {!poll.is_revealed && (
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
                                      {alreadyVoted ? " — already voted ✓" : ""}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          ) : (
                            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 text-center text-gray-600">
                              You do not have anyone available to vote as in
                              this poll.
                            </div>
                          )}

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
                        </>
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
                            <h4 className="text-xl font-bold">Final results</h4>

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

                      {isCreator && (
                        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-5">
                          <button
                            type="button"
                            onClick={() => void resetPoll(poll.id)}
                            disabled={
                              numberOfVotes === 0 || busyPollId === poll.id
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
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {createdPolls.length === 0 && (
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
