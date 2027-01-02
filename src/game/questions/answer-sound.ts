import { useGameSound } from "../sound/context";

/** One sound for a right answer and one for a wrong one. */
export function useAnswerSound(): (right: boolean) => void {
  const play = useGameSound();
  return (right) => {
    play(right ? "good" : "bad");
  };
}
