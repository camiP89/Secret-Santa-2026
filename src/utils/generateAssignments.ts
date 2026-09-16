export type SecretSantaAssignments = Record<string, string>;

export function generateAssignments(names: string[]): SecretSantaAssignments {
  let recipients: string[];

  do {
    recipients = [...names].sort(() => Math.random() - 0.5);
  } while (names.some((name, index) => name === recipients[index]));

  return Object.fromEntries(
    names.map((name, index) => [name, recipients[index]!]),
  );
}
