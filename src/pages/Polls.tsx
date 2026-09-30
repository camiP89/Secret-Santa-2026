import { useEffect, useState } from "react";

import type { Poll, PollType } from "../data/polls";
import { familyMembers } from "../data/familyMembers";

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

  const [createdPolls, setCreatedPolls] = useState<Poll[]>([]);

  const [currentVoters, setCurrentVoters] = useState<Record<number, string>>(
    {},
  );

  const [winnerRevealed, setWinnerRevealed] = useState<Record<number, boolean>>(
    {},
  );

  function togglePlayer(playerName: string) {
    setSelectedPeople((previousPeople) =>
      previousPeople.includes(playerName)
        ? previousPeople.filter((name) => name !== playerName)
        : [...previousPeople, playerName],
    );
  }

  function toggleSelectAll() {
    if (selectedPeople.length === familyMembers.length) {
      setSelectedPeople([]);
    } else {
      setSelectedPeople(familyMembers.map((member) => member.name));
    }
  }

  function toggleEligibleVoter(voterName: string) {
    setEligibleVoters((previousVoters) =>
      previousVoters.includes(voterName)
        ? previousVoters.filter((name) => name !== voterName)
        : [...previousVoters, voterName],
    );
  }

  function toggleAllEligibleVoters() {
    if (eligibleVoters.length === familyMembers.length) {
      setEligibleVoters([]);
    } else {
      setEligibleVoters(familyMembers.map((member) => member.name));
    }
  }

  function updateCustomOption(index: number, value: string) {
    setCustomOptions((previousOptions) =>
      previousOptions.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  function addCustomOption() {
    setCustomOptions((previousOptions) => [...previousOptions, ""]);
  }

  function removeCustomOption(indexToRemove: number) {
    if (customOptions.length <= 2) {
      return;
    }

    setCustomOptions((previousOptions) =>
      previousOptions.filter((option, index) => index !== indexToRemove),
    );
  }

  function updateThisOrThatOption(index: number, value: string) {
    setThisOrThatOptions((previousOptions) =>
      previousOptions.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  function createPoll() {
    if (question.trim() === "") {
      window.alert("Please enter a poll question.");
      return;
    }

    let options: string[] = [];

    if (pollType === "people") {
      options = selectedPeople;
    }

    if (pollType === "multiple-choice") {
      options = customOptions.filter((option) => option.trim() !== "");
    }

    if (pollType === "this-or-that") {
      options = thisOrThatOptions.filter((option) => option.trim() !== "");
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
      question: question,
      type: pollType,
      options: options,
      eligibleVoters: eligibleVoters,
      votes: {},
    };

    setCreatedPolls((previousPolls) => [...previousPolls, newPoll]);

    setQuestion("");

    setSelectedPeople([]);

    setCustomOptions(["", ""]);

    setThisOrThatOptions(["", ""]);

    setEligibleVoters(familyMembers.map((member) => member.name));
  }

  function handleVote(pollId: number, option: string) {
    const currentVoter = currentVoters[pollId] ?? "";

    if (currentVoter === "") {
      window.alert("Please choose who is voting first.");
      return;
    }

    const poll = createdPolls.find((poll) => poll.id === pollId);

    if (!poll) {
      return;
    }

    if (poll.votes[currentVoter]) {
      window.alert(`${currentVoter} has already voted in this poll.`);
      return;
    }

    setCreatedPolls((previousPolls) =>
      previousPolls.map((poll) =>
        poll.id === pollId
          ? {
              ...poll,

              votes: {
                ...poll.votes,

                [currentVoter]: option,
              },
            }
          : poll,
      ),
    );

    /*
      After somebody votes, put the dropdown
      back to "Choose a person".

      Their name will then be greyed out
      because they have already voted.
    */
    setCurrentVoters((previousVoters) => ({
      ...previousVoters,

      [pollId]: "",
    }));
  }

  function resetPoll(pollId: number) {
    const confirmed = window.confirm("Reset all votes for this poll?");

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

  function deletePoll(pollId: number) {
    const confirmed = window.confirm("Delete this poll completely?");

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
    This watches the polls.

    When everybody who is allowed to vote
    has voted, React waits 2 seconds.

    Then it reveals the winner.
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
    <main className="min-h-screen bg-cream px-6 py-10">
      <h1 className="text-4xl font-bold">Christmas Polls</h1>

      <p className="mt-2">Create a poll and let the family vote.</p>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">Create a Poll</h2>

        {/* QUESTION */}

        <div className="mt-4">
          <label htmlFor="question">Poll question</label>

          <input
            id="question"
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Who would make the best Santa?"
            className="mt-2 block w-full max-w-xl border p-3"
          />
        </div>

        {/* POLL TYPE */}

        <div className="mt-6">
          <label htmlFor="poll-type">Poll type</label>

          <select
            id="poll-type"
            value={pollType}
            onChange={(event) => setPollType(event.target.value as PollType)}
            className="mt-2 block border p-3"
          >
            <option value="people">People</option>

            <option value="multiple-choice">Multiple Choice</option>

            <option value="this-or-that">This or That</option>
          </select>
        </div>

        {/* PEOPLE POLL OPTIONS */}

        {pollType === "people" && (
          <div className="mt-6">
            <h3 className="font-bold">Who can people vote for?</h3>

            <label className="mt-3 flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={selectedPeople.length === familyMembers.length}
                onChange={toggleSelectAll}
              />
              Select all
            </label>

            <div className="mt-3 flex flex-col gap-2">
              {familyMembers.map((member) => (
                <label key={member.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedPeople.includes(member.name)}
                    onChange={() => togglePlayer(member.name)}
                  />

                  <span>{member.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* MULTIPLE CHOICE */}

        {pollType === "multiple-choice" && (
          <div className="mt-6">
            <h3 className="font-bold">Poll options</h3>

            <div className="mt-3 flex max-w-xl flex-col gap-3">
              {customOptions.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(event) =>
                      updateCustomOption(index, event.target.value)
                    }
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 border p-3"
                  />

                  <button
                    type="button"
                    onClick={() => removeCustomOption(index)}
                    disabled={customOptions.length <= 2}
                    className="rounded border px-3 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addCustomOption}
              className="mt-4 rounded border px-4 py-2"
            >
              + Add option
            </button>
          </div>
        )}

        {/* THIS OR THAT */}

        {pollType === "this-or-that" && (
          <div className="mt-6">
            <h3 className="font-bold">Choose the two options</h3>

            <div className="mt-3 flex max-w-xl flex-col gap-3">
              {thisOrThatOptions.map((option, index) => (
                <input
                  key={index}
                  type="text"
                  value={option}
                  onChange={(event) =>
                    updateThisOrThatOption(index, event.target.value)
                  }
                  placeholder={index === 0 ? "Option 1" : "Option 2"}
                  className="border p-3"
                />
              ))}
            </div>
          </div>
        )}

        {/* WHO IS ALLOWED TO VOTE */}

        <div className="mt-10">
          <h3 className="text-xl font-bold">Who can vote in this poll?</h3>

          <p className="mt-1">
            Choose the family members who are involved in this poll.
          </p>

          <label className="mt-3 flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={eligibleVoters.length === familyMembers.length}
              onChange={toggleAllEligibleVoters}
            />
            Select all
          </label>

          <div className="mt-3 flex flex-col gap-2">
            {familyMembers.map((member) => (
              <label key={member.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={eligibleVoters.includes(member.name)}
                  onChange={() => toggleEligibleVoter(member.name)}
                />

                <span>{member.name}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* CREATE POLL */}

      <button
        type="button"
        onClick={createPoll}
        className="mt-8 rounded bg-christmas-red px-6 py-3 font-bold text-white"
      >
        Create Poll
      </button>

      {/* CREATED POLLS */}

      {createdPolls.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">Family Polls</h2>

          <div className="mt-4 flex flex-col gap-6">
            {createdPolls.map((poll) => {
              const currentVoter = currentVoters[poll.id] ?? "";

              const numberOfVotes = Object.keys(poll.votes).length;

              const totalVoters = poll.eligibleVoters.length;

              const allVotesAreIn =
                totalVoters > 0 && numberOfVotes === totalVoters;

              const hasRevealedWinner = winnerRevealed[poll.id] === true;

              const winnerInfo = getWinnerInfo(poll);

              return (
                <div
                  key={poll.id}
                  className="max-w-xl rounded border bg-white p-5"
                >
                  <h3 className="text-xl font-bold">{poll.question}</h3>

                  {/* PROGRESS */}

                  <p className="mt-3 font-semibold">
                    {numberOfVotes} of {totalVoters} people have voted
                  </p>

                  {/* VOTER DROPDOWN */}

                  {!allVotesAreIn && (
                    <div className="mt-4">
                      <label htmlFor={`voter-${poll.id}`} className="font-bold">
                        Who is voting?
                      </label>

                      <select
                        id={`voter-${poll.id}`}
                        value={currentVoter}
                        onChange={(event) =>
                          setCurrentVoters((previousVoters) => ({
                            ...previousVoters,

                            [poll.id]: event.target.value,
                          }))
                        }
                        className="mt-2 block w-full border p-3"
                      >
                        <option value="">Choose a person</option>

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
                                ? " — already voted"
                                : ""}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {/* OPTIONS AND RESULTS */}

                  {!allVotesAreIn && (
                    <div className="mt-4 flex flex-col gap-2">
                      {poll.options.map((option, optionIndex) => {
                        const voteCount = Object.values(poll.votes).filter(
                          (vote) => vote === option,
                        ).length;

                        return (
                          <button
                            key={`${option}-${optionIndex}`}
                            type="button"
                            onClick={() => handleVote(poll.id, option)}
                            className="flex justify-between rounded border bg-white p-3 text-left"
                          >
                            <span>{option}</span>

                            <span>
                              {voteCount} {voteCount === 1 ? "vote" : "votes"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* WAITING FOR WINNER */}

                  {allVotesAreIn && !hasRevealedWinner && (
                    <div className="mt-6 rounded border p-5 text-center">
                      <p className="text-xl font-bold">🎄 All votes are in!</p>

                      <p className="mt-2">Counting the votes...</p>
                    </div>
                  )}

                  {/* WINNER */}

                  {allVotesAreIn && hasRevealedWinner && (
                    <div className="mt-6">
                      {winnerInfo.winners.length === 1 ? (
                        <div className="rounded border p-6 text-center">
                          <p className="text-lg font-bold">🎉🏆 WINNER 🏆🎉</p>

                          <p className="mt-3 text-3xl font-bold">
                            {winnerInfo.winners[0]}
                          </p>

                          <p className="mt-2">
                            {winnerInfo.highestVotes}{" "}
                            {winnerInfo.highestVotes === 1 ? "vote" : "votes"}
                          </p>
                        </div>
                      ) : (
                        <div className="rounded border p-6 text-center">
                          <p className="text-xl font-bold">🤝 It's a tie!</p>

                          <div className="mt-3">
                            {winnerInfo.winners.map((winner) => (
                              <p key={winner} className="font-bold">
                                {winner} — {winnerInfo.highestVotes} votes
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* FINAL RESULTS */}

                      <div className="mt-5">
                        <h4 className="font-bold">Final results</h4>

                        <div className="mt-2 flex flex-col gap-2">
                          {poll.options.map((option, optionIndex) => {
                            const voteCount = Object.values(poll.votes).filter(
                              (vote) => vote === option,
                            ).length;

                            return (
                              <div
                                key={`${option}-${optionIndex}`}
                                className="flex justify-between rounded border p-3"
                              >
                                <span>{option}</span>

                                <span>
                                  {voteCount}{" "}
                                  {voteCount === 1 ? "vote" : "votes"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* RESET / DELETE */}

                      <div className="mt-6 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => resetPoll(poll.id)}
                          className="rounded bg-pine px-4 py-2 font-bold text-white"
                        >
                          🔄 Reset Poll
                        </button>

                        <button
                          type="button"
                          onClick={() => deletePoll(poll.id)}
                          className="rounded border px-4 py-2"
                        >
                          🗑 Delete Poll
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

export default Polls;
