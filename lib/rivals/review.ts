import { displayAttempt } from "../mentalist/least-order";
import type { Question } from "../mentalist/model";

export function reviewInput(question: Question, input: string) {
  const trial = question.visual?.coinTrials ? /^tosses:([HT]+):(.+)$/.exec(input) : null;
  const response = trial?.[2] ?? input;
  const field = question.control.fields && /^part:(\d+):(.+)$/.exec(response);

  return {
    part: field ? question.control.fields?.[Number(field[1])]?.label : undefined,
    tosses: trial ? [...trial[1]].join(" · ") : undefined,
    answer: field ? field[2] : question.control.fields
      ? response.split("|").join(" · ")
      : question.control.limit
        ? response.split(";").map(pair => `(${pair.replace(",", ", ")})`).join(", ")
        : displayAttempt(response),
  };
}
