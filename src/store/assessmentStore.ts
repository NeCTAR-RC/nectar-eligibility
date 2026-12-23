import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type {
  AssessmentState,
  AssessmentActions,
  EligibilityOutcome,
} from "./types";
import { INITIAL_ANSWERS, replayAnswers, resolveOutcome } from "./flowEngine";
import { saveToStorage, loadFromStorage } from "./persistence";

const INITIAL_STATE: AssessmentState = {
  sessionId: null,
  answers: { ...INITIAL_ANSWERS },
  sessionExpired: false,
};

export const useAssessmentStore = create<AssessmentState & AssessmentActions>()(
  immer((set) => ({
    ...INITIAL_STATE,

    setAnswer: (key, value) =>
      set((state) => {
        (state.answers[key] as typeof value) = value;
        state.sessionExpired = false;
      }),

    startOver: () =>
      set(() => ({
        ...INITIAL_STATE,
        answers: { ...INITIAL_ANSWERS },
      })),

    setSessionExpired: (expired) =>
      set((state) => {
        state.sessionExpired = expired;
      }),

    initSession: (sessionId) =>
      set(() => {
        const stored = loadFromStorage(sessionId);
        if (stored) {
          const merged = { ...INITIAL_ANSWERS, ...stored };
          const { trimmedAnswers } = replayAnswers(merged);
          return { sessionId, answers: trimmedAnswers };
        }
        return { ...INITIAL_STATE, sessionId, answers: { ...INITIAL_ANSWERS } };
      }),
  })),
);

/**
 * The eligibility outcome of the current answers, or null while they do not
 * reach one yet. Worked out on every read rather than stored, so it follows
 * an answer that changed without Continue (browser Back, edit, Forward).
 */
export function selectOutcome(
  state: AssessmentState,
): EligibilityOutcome | null {
  return resolveOutcome(state.answers);
}

useAssessmentStore.subscribe((state) => {
  if (state.sessionId) {
    saveToStorage(state.answers, state.sessionId);
  }
});
