import { PRESERVATION_DEADLINE_SECONDS } from "./constants";

export type Ending = "A" | "B" | "C";

export type EndingInputs = {
  finalCodeSucceeded: boolean;
  elapsedSeconds: number;
  preservationComplete: boolean;
  preservationCompletedAtSeconds: number | null;
  roundOne: { A: number | null; B: number | null; C: number | null };
  runoffComplete: boolean;
  roundTwo: { A: number | null; B: number | null; C: number | null };
};

export function recommendEnding(input: EndingInputs): Ending | null {
  if (!input.finalCodeSucceeded) return null;

  const preservationOnTime =
    input.preservationComplete &&
    input.preservationCompletedAtSeconds !== null &&
    input.preservationCompletedAtSeconds <= PRESERVATION_DEADLINE_SECONDS;

  if (!preservationOnTime && input.elapsedSeconds >= PRESERVATION_DEADLINE_SECONDS) {
    return "C";
  }

  const roundOneResult = thresholdWinner(input.roundOne);
  if (roundOneResult === "C") return "C";
  if (roundOneResult && preservationOnTime) return roundOneResult;
  if (roundOneResult && !preservationOnTime) return null;

  if (!input.runoffComplete) return null;

  const runoffResult = thresholdWinner(input.roundTwo);
  if (runoffResult === "C") return "C";
  if (runoffResult && preservationOnTime) return runoffResult;
  if (runoffResult && !preservationOnTime) return null;

  return "C";
}

function thresholdWinner(
  votes: EndingInputs["roundOne"],
): Ending | null {
  const winner = (["A", "B", "C"] as const).find(
    (option) => votes[option] !== null && (votes[option] ?? 0) >= 14,
  );
  return winner ?? null;
}
