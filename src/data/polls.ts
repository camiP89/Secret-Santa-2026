export type PollType = "people" | "multiple-choice" | "this-or-that";

export type Poll = {
  id: number;
  question: string;
  type: PollType;
  options: string[];
  votes: Record<string, string>;
};
