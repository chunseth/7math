import assert from "node:assert/strict";
import test from "node:test";
import { reviewInput } from "../lib/rivals/review";
import { raceDecision, raceLeaseMs } from "../lib/rivals/model";

const start = 10_000;
const active = (resolved = 0, mistakes = 0, lastSeen = start) => ({ resolved, mistakes, lastSeen, finishedMs: null });
const finished = (mistakes: number, finishedMs: number) => ({ ...active(12, mistakes), finishedMs });

test("Rivals awards accuracy first and uses time for equally accurate finishes", () => {
  assert.deepEqual(raceDecision([finished(1, 100), finished(0, 200)], start + 200),
    { reason: "finished", winner: 1 });
  assert.deepEqual(raceDecision([finished(1, 100), finished(1, 200)], start + 200),
    { reason: "finished", winner: 0 });
  assert.deepEqual(raceDecision([finished(1, 100), finished(1, 100)], start + 100),
    { reason: "finished", winner: null });
});

test("Rivals waits for the second finisher and expires only unfinished players", () => {
  const first = finished(2, 30);
  assert.equal(raceDecision([first, active()], start + raceLeaseMs - 1), null);
  assert.deepEqual(raceDecision([active(), first], start + raceLeaseMs), { reason: "forfeit", winner: 1 });
  assert.deepEqual(raceDecision([active(), active()], start + raceLeaseMs), { reason: "abandoned", winner: null });
});

test("Rivals keeps connected players racing past ten minutes", () => {
  const now = start + 15 * 60_000;
  const connected = active(9, 1, now - 1);
  assert.equal(raceDecision([connected, active(8, 0, now)], now), null);
  assert.equal(raceDecision([connected, finished(2, 50)], now), null);
  assert.deepEqual(raceDecision([connected, active(8, 0, now - raceLeaseMs)], now),
    { reason: "forfeit", winner: 0 });
});

test("Rivals ends as soon as a finisher cannot be beaten on mistakes", () => {
  assert.deepEqual(raceDecision([finished(0, 80), active(1, 0)], start + 80),
    { reason: "finished", winner: 0 });
  assert.equal(raceDecision([finished(2, 80), active(5, 1)], start + 80), null);
  assert.deepEqual(raceDecision([active(6, 2), finished(2, 80)], start + 100),
    { reason: "finished", winner: 1 });
});


test("Rivals mistake review displays submitted values without encoded answer prefixes", () => {
  const choice = { prompt: "Which is least:", control: { kind: "choice", options: ["-2", "4", "1"] } };
  assert.equal(reviewInput(choice, "order:-2|4").answer, "-2, 4");
  const coordinate = { prompt: "Plot the points.", control: { kind: "scatterplot", limit: 5 } };
  assert.equal(reviewInput(coordinate, "1,-2;3,4").answer, "(1, -2), (3, 4)");
  const trial = {
    prompt: "Count the results.",
    control: { kind: "simulation", fields: [{ label: "Heads", options: ["0", "1", "2", "3"] }] },
    visual: { kind: "simulation", coinTrials: 3 },
  };
  assert.deepEqual(reviewInput(trial, "tosses:HTH:part:0:01"), { part: "Heads", tosses: "H · T · H", answer: "01" });
});
