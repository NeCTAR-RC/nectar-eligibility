import { describe, it, expect, beforeEach } from "vitest";
import type { AssessmentAnswers } from "./types";
import { INITIAL_ANSWERS } from "./flowEngine";
import { saveToStorage } from "./persistence";
import { useAssessmentStore, selectOutcome } from "./assessmentStore";

const LOCAL_ANSWERS: AssessmentAnswers = {
  ...INITIAL_ANSWERS,
  role: "researcher",
  australianAffiliation: "yes",
  funding: ["none-of-the-above"],
  memberOrganisation: "yes",
};

function answer<K extends keyof AssessmentAnswers>(
  key: K,
  value: AssessmentAnswers[K],
) {
  useAssessmentStore.getState().setAnswer(key, value);
}

function currentOutcome() {
  return selectOutcome(useAssessmentStore.getState());
}

describe("selectOutcome", () => {
  beforeEach(() => {
    localStorage.clear();
    useAssessmentStore.getState().startOver();
  });

  it("is null before the answers reach an outcome", () => {
    answer("role", "researcher");
    answer("australianAffiliation", "yes");
    answer("funding", ["none-of-the-above"]);
    expect(currentOutcome()).toBeNull();
  });

  it("follows an answer changed after the outcome was first reached", () => {
    answer("role", "researcher");
    answer("australianAffiliation", "yes");
    answer("funding", ["none-of-the-above"]);
    answer("memberOrganisation", "yes");
    expect(currentOutcome()).toBe("local");

    answer("memberOrganisation", "no");
    expect(currentOutcome()).toBe("not-eligible");

    answer("funding", ["ncris"]);
    expect(currentOutcome()).toBe("national");
  });

  it("gives the outcome of a restored session", () => {
    saveToStorage({ ...LOCAL_ANSWERS, acknowledgedRequirements: true }, "101");
    useAssessmentStore.getState().initSession("101");
    expect(currentOutcome()).toBe("local");
  });

  it("follows a switch to another session and back", () => {
    useAssessmentStore.getState().initSession("101");
    answer("role", "researcher");
    answer("australianAffiliation", "yes");
    answer("funding", ["none-of-the-above"]);
    answer("memberOrganisation", "yes");
    expect(currentOutcome()).toBe("local");

    useAssessmentStore.getState().initSession("202");
    expect(currentOutcome()).toBeNull();

    useAssessmentStore.getState().initSession("101");
    expect(currentOutcome()).toBe("local");
  });
});
