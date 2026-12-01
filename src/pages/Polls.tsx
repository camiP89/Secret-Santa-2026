import { useEffect, useState } from "react";

import type { Poll, PollType } from "../data/polls";
import { familyMembers } from "../data/familyMembers";

const POLLS_STORAGE_KEY = "secret-santa-christmas-polls";

function Polls() {
  const [question, setQuestion] = useState("");

  const [pollType, setPollType] = useState<PollType>("people");

  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);

  const [customOptions, setCustomOptions] = useState<string[]>(["", ""]);

  const [thisOrThatOptions, setThisOrThatOptions] = useState<string[]>([
    "",
    "",
  ]);

  const [eligibleVoters, setEligibleVoters] = useState<string[]>(
    familyMembers.map((member) => member.name),
  );

  const [createdPolls, setCreatedPolls] = useState<Poll[]>(() => {
    const savedPolls = localStorage.getItem(POLLS_STORAGE_KEY);

    if (!savedPolls) {
      return [];
    }

    try {
      return JSON.parse(savedPolls) as Poll[];
    } catch {
      return [];
    }
  });

  const [currentVoters, setCurrentVoters] = useState<Record<number, string>>(
    {},
  );

  const [winnerRevealed, setWinnerRevealed] = useState<Record<number, boolean>>(
    {},
  );

  /*
    Save polls whenever they change.
  */
  useEffect(() => {
    localStorage.setItem(POLLS_STORAGE_KEY, JSON.stringify(createdPolls));
  }, [createdPolls]);

  /*
    Select or remove a person from a "people" poll.
  */
  function togglePlayer(playerName: string) {
    setSelectedPeople((previousPeople) =>
      previousPeople.includes(playerName)
        ? previousPeople.filter((name) => name !== playerName)
        : [...previousPeople, playerName],
    );
  }

  /*
    Select or clear everyone in a "people" poll.
  */
  function toggleSelectAll() {
    if (selectedPeople.length === familyMembers.length) {
      setSelectedPeople([]);
    } else {
      setSelectedPeople(familyMembers.map((member) => member.name));
    }
  }

  /*
    Choose who is allowed to vote.
  */
  function toggleEligibleVoter(voterName: string) {
    setEligibleVoters((previousVoters) =>
      previousVoters.includes(voterName)
        ? previousVoters.filter((name) => name !== voterName)
        : [...previousVoters, voterName],
    );
  }

  /*
    Select or clear all eligible voters.
  */
  function toggleAllEligibleVoters() {
    if (eligibleVoters.length === familyMembers.length) {
      setEligibleVoters([]);
    } else {
      setEligibleVoters(familyMembers.map((member) => member.name));
    }
  }

  /*
    Update one multiple-choice option.
  */
  function updateCustomOption(index: number, value: string) {
    setCustomOptions((previousOptions) =>
      previousOptions.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  /*
    Add another multiple-choice option.
  */
  function addCustomOption() {
    setCustomOptions((previousOptions) => [...previousOptions, ""]);
  }

  /*
    Remove a multiple-choice option.

    At least two options must always remain.
  */
  function removeCustomOption(indexToRemove: number) {
    if (customOptions.length <= 2) {
      return;
    }

    setCustomOptions((previousOptions) =>
      previousOptions.filter((_, index) => index !== indexToRemove),
    );
  }

  /*
    Update one side of a "This or That" poll.
  */
  function updateThisOrThatOption(index: number, value: string) {
    setThisOrThatOptions((previousOptions) =>
      previousOptions.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  /*
    Create a new poll.
  */
  function createPoll() {
    const cleanedQuestion = question.trim();

    if (cleanedQuestion === "") {
      window.alert("Please enter a poll question.");
      return;
    }

    let options: string[] = [];

    if (pollType === "people") {
      options = selectedPeople;
    }

    if (pollType === "multiple-choice") {
      options = customOptions
        .map((option) => option.trim())
        .filter((option) => option !== "");
    }

    if (pollType === "this-or-that") {
      options = thisOrThatOptions
        .map((option) => option.trim())
        .filter((option) => option !== "");
    }

    if (options.length < 2) {
      window.alert("Please choose or enter at least two options.");
      return;
    }

    if (eligibleVoters.length === 0) {
      window.alert("Please choose at least one person who can vote.");
      return;
    }

    const newPoll: Poll = {
      id: Date.now(),
      question: cleanedQuestion,
      type: pollType,
      options,
      eligibleVoters,
      votes: {},
    };

    setCreatedPolls((previousPolls) => [newPoll, ...previousPolls]);

    setQuestion("");
    setPollType("people");
    setSelectedPeople([]);
    setCustomOptions(["", ""]);
    setThisOrThatOptions(["", ""]);
    setEligibleVoters(familyMembers.map((member) => member.name));
  }

  /*
    Record one person's vote.
  */
  function handleVote(pollId: number, option: string) {
    const currentVoter = currentVoters[pollId] ?? "";

    if (currentVoter === "") {
      window.alert("Please choose who is voting first.");
      return;
    }

    const poll = createdPolls.find((currentPoll) => currentPoll.id === pollId);

    if (!poll) {
      return;
    }

    if (!poll.eligibleVoters.includes(currentVoter)) {
      window.alert("This person is not allowed to vote in this poll.");
      return;
    }

    if (poll.votes[currentVoter]) {
      window.alert(`${currentVoter} has already voted in this poll.`);
      return;
    }

    setCreatedPolls((previousPolls) =>
      previousPolls.map((currentPoll) =>
        currentPoll.id === pollId
          ? {
              ...currentPoll,
              votes: {
                ...currentPoll.votes,
                [currentVoter]: option,
              },
            }
          : currentPoll,
      ),
    );

    /*
      After voting, reset the voter dropdown.

      This helps stop the next person accidentally
      voting under the previous person's name.
    */
    setCurrentVoters((previousVoters) => ({
      ...previousVoters,
      [pollId]: "",
    }));
  }

  /*
    Reset all votes in one poll.
  */
  function resetPoll(pollId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to reset all votes for this poll?",
    );

    if (!confirmed) {
      return;
    }

    setCreatedPolls((previousPolls) =>
      previousPolls.map((poll) =>
        poll.id === pollId
          ? {
              ...poll,
              votes: {},
            }
          : poll,
      ),
    );

    setCurrentVoters((previousVoters) => ({
      ...previousVoters,
      [pollId]: "",
    }));

    setWinnerRevealed((previousWinners) => ({
      ...previousWinners,
      [pollId]: false,
    }));
  }

  /*
    Delete an entire poll.
  */
  function deletePoll(pollId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this poll completely?",
    );

    if (!confirmed) {
      return;
    }

    setCreatedPolls((previousPolls) =>
      previousPolls.filter((poll) => poll.id !== pollId),
    );

    setCurrentVoters((previousVoters) => {
      const updatedVoters = {
        ...previousVoters,
      };

      delete updatedVoters[pollId];

      return updatedVoters;
    });

    setWinnerRevealed((previousWinners) => {
      const updatedWinners = {
        ...previousWinners,
      };

      delete updatedWinners[pollId];

      return updatedWinners;
    });
  }

  /*
    Work out the winner or winners.
  */
  function getWinnerInfo(poll: Poll) {
    const totalVotes = Object.keys(poll.votes).length;

    if (totalVotes === 0) {
      return {
        winners: [],
        highestVotes: 0,
      };
    }

    const results = poll.options.map((option) => {
      const voteCount = Object.values(poll.votes).filter(
        (vote) => vote === option,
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

  /*
    When everyone has voted, wait two seconds
    before revealing the result.
  */
  useEffect(() => {
    const timers: number[] = [];

    createdPolls.forEach((poll) => {
      const numberOfVotes = Object.keys(poll.votes).length;

      const allVotesAreIn =
        poll.eligibleVoters.length > 0 &&
        numberOfVotes === poll.eligibleVoters.length;

      const alreadyRevealed = winnerRevealed[poll.id] === true;

      if (allVotesAreIn && !alreadyRevealed) {
        const timer = window.setTimeout(() => {
          setWinnerRevealed((previousWinners) => ({
            ...previousWinners,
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

  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* HERO */}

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
            who's taking part and let the family decide.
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

        {/* CREATE POLL */}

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

          {/* STEP ONE */}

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

          {/* STEP TWO */}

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
              {/* PEOPLE */}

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

              {/* MULTIPLE CHOICE */}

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

              {/* THIS OR THAT */}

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

            {/* PEOPLE OPTIONS */}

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
                    onClick={toggleSelectAll}
                    className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-gray-100"
                  >
                    {selectedPeople.length === familyMembers.length
                      ? "Clear all"
                      : "Select all"}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  {familyMembers.map((member) => {
                    const isSelected = selectedPeople.includes(member.name);

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => togglePlayer(member.name)}
                        aria-pressed={isSelected}
                        className={`rounded-full border-2 px-5 py-3 font-semibold transition ${
                          isSelected
                            ? "border-green-800 bg-green-800 text-white shadow"
                            : "border-gray-200 bg-white text-gray-700 hover:border-green-500"
                        }`}
                      >
                        {isSelected ? "✓ " : ""}
                        {member.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MULTIPLE CHOICE OPTIONS */}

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

            {/* THIS OR THAT OPTIONS */}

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

          {/* STEP THREE */}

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
                  {eligibleVoters.length} of {familyMembers.length} selected
                </p>

                <button
                  type="button"
                  onClick={toggleAllEligibleVoters}
                  className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-gray-100"
                >
                  {eligibleVoters.length === familyMembers.length
                    ? "Clear all"
                    : "Select all"}
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {familyMembers.map((member) => {
                  const canVote = eligibleVoters.includes(member.name);

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleEligibleVoter(member.name)}
                      aria-pressed={canVote}
                      className={`rounded-full border-2 px-5 py-3 font-semibold transition ${
                        canVote
                          ? "border-green-800 bg-green-800 text-white shadow"
                          : "border-gray-200 bg-white text-gray-700 hover:border-green-500"
                      }`}
                    >
                      {canVote ? "✓ " : ""}
                      {member.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CREATE BUTTON */}

          <button
            type="button"
            onClick={createPoll}
            className="mt-10 w-full rounded-2xl bg-gradient-to-r from-red-900 to-red-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
          >
            🎄 Create Christmas Poll
          </button>
        </section>

        {/* ACTIVE POLLS */}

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
                Choose who's voting and then select their answer.
              </p>
            </div>

            <div className="mx-auto mt-10 flex max-w-3xl flex-col gap-8">
              {createdPolls.map((poll) => {
                const currentVoter = currentVoters[poll.id] ?? "";

                const numberOfVotes = Object.keys(poll.votes).length;

                const totalVoters = poll.eligibleVoters.length;

                const allVotesAreIn =
                  totalVoters > 0 && numberOfVotes === totalVoters;

                const hasRevealedWinner = winnerRevealed[poll.id] === true;

                const winnerInfo = getWinnerInfo(poll);

                const progress =
                  totalVoters === 0
                    ? 0
                    : Math.round((numberOfVotes / totalVoters) * 100);

                const pollTypeLabel =
                  poll.type === "people"
                    ? "People Poll"
                    : poll.type === "multiple-choice"
                      ? "Multiple Choice"
                      : "This or That";

                return (
                  <article
                    key={poll.id}
                    className="overflow-hidden rounded-3xl bg-white shadow-xl"
                  >
                    {/* POLL HEADER */}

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
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 sm:p-8">
                      {/* VOTING */}

                      {!allVotesAreIn && (
                        <>
                          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-5">
                            <label
                              htmlFor={`voter-${poll.id}`}
                              className="block text-lg font-bold text-gray-900"
                            >
                              👤 Who is voting?
                            </label>

                            <p className="mt-1 text-sm text-gray-600">
                              Choose your name before selecting your answer.
                            </p>

                            <select
                              id={`voter-${poll.id}`}
                              value={currentVoter}
                              onChange={(event) =>
                                setCurrentVoters((previousVoters) => ({
                                  ...previousVoters,

                                  [poll.id]: event.target.value,
                                }))
                              }
                              className="mt-4 block w-full rounded-xl border-2 border-amber-300 bg-white px-4 py-3 font-semibold outline-none focus:border-red-800"
                            >
                              <option value="">Choose your name...</option>

                              {familyMembers
                                .filter((member) =>
                                  poll.eligibleVoters.includes(member.name),
                                )
                                .map((member) => (
                                  <option
                                    key={member.id}
                                    value={member.name}
                                    disabled={Boolean(poll.votes[member.name])}
                                  >
                                    {member.name}
                                    {poll.votes[member.name]
                                      ? " — already voted ✓"
                                      : ""}
                                  </option>
                                ))}
                            </select>
                          </div>

                          <div className="mt-6">
                            <p className="mb-3 font-bold text-gray-700">
                              Choose your answer:
                            </p>

                            <div className="flex flex-col gap-3">
                              {poll.options.map((option, optionIndex) => (
                                <button
                                  key={`${option}-${optionIndex}`}
                                  type="button"
                                  onClick={() => handleVote(poll.id, option)}
                                  disabled={currentVoter === ""}
                                  className="group flex items-center justify-between rounded-2xl border-2 border-gray-200 bg-white p-4 text-left font-semibold transition hover:border-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-white"
                                >
                                  <span>{option}</span>

                                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 transition group-hover:bg-green-800 group-hover:text-white">
                                    ✓
                                  </span>
                                </button>
                              ))}
                            </div>

                            {currentVoter === "" && (
                              <p className="mt-3 text-center text-sm text-gray-500">
                                ↑ Choose your name first to unlock the answers.
                              </p>
                            )}
                          </div>
                        </>
                      )}

                      {/* COUNTING */}

                      {allVotesAreIn && !hasRevealedWinner && (
                        <div className="py-10 text-center">
                          <div className="text-5xl">🗳️</div>

                          <h4 className="mt-4 text-2xl font-bold">
                            All votes are in!
                          </h4>

                          <p className="mt-2 text-gray-600">
                            Counting the votes...
                          </p>

                          <div className="mx-auto mt-6 flex w-fit gap-2">
                            <span className="h-3 w-3 animate-bounce rounded-full bg-red-800"></span>

                            <span className="h-3 w-3 animate-bounce rounded-full bg-green-800"></span>

                            <span className="h-3 w-3 animate-bounce rounded-full bg-amber-500"></span>
                          </div>
                        </div>
                      )}

                      {/* WINNER */}

                      {allVotesAreIn && hasRevealedWinner && (
                        <div>
                          {winnerInfo.winners.length === 1 ? (
                            <div className="rounded-3xl bg-gradient-to-br from-amber-50 to-yellow-100 p-8 text-center ring-2 ring-amber-300">
                              <div className="text-5xl">🏆</div>

                              <p className="mt-4 text-sm font-black uppercase tracking-[0.3em] text-amber-700">
                                Winner
                              </p>

                              <h4 className="mt-3 text-4xl font-bold text-gray-900">
                                {winnerInfo.winners[0]}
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
                                  <p key={winner} className="text-xl font-bold">
                                    {winner} — {winnerInfo.highestVotes}{" "}
                                    {winnerInfo.highestVotes === 1
                                      ? "vote"
                                      : "votes"}
                                  </p>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* FINAL RESULTS */}

                          <div className="mt-8">
                            <h4 className="text-xl font-bold">Final results</h4>

                            <div className="mt-4 flex flex-col gap-4">
                              {poll.options.map((option, optionIndex) => {
                                const voteCount = Object.values(
                                  poll.votes,
                                ).filter((vote) => vote === option).length;

                                const percentage =
                                  numberOfVotes === 0
                                    ? 0
                                    : Math.round(
                                        (voteCount / numberOfVotes) * 100,
                                      );

                                return (
                                  <div
                                    key={`${option}-${optionIndex}`}
                                    className="rounded-2xl border border-gray-200 p-4"
                                  >
                                    <div className="flex justify-between gap-4">
                                      <span className="font-semibold">
                                        {option}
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
                                      ></div>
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

                      {/* CONTROLS */}

                      <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-5">
                        <button
                          type="button"
                          onClick={() => resetPoll(poll.id)}
                          disabled={numberOfVotes === 0}
                          className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          🔄 Reset votes
                        </button>

                        <button
                          type="button"
                          onClick={() => deletePoll(poll.id)}
                          className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-800 transition hover:bg-red-50"
                        >
                          🗑 Delete poll
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* EMPTY STATE */}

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
