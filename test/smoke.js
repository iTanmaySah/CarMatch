const assert = require("node:assert/strict");
const { recommendCars } = require("../lib/recommendation");
const cars = require("../data/cars");

const result = recommendCars(cars, {
  budgetLakh: 13,
  bodyStyle: "suv",
  fuel: "petrol",
  transmission: "automatic",
  familySize: 5,
  priority: "safety",
  useCase: "city",
  mustHaveSafety: true
});

assert.ok(result.shortlist.length > 0, "expected shortlist recommendations");
assert.ok(
  result.shortlist[0].fitScore >= result.shortlist[result.shortlist.length - 1].fitScore,
  "expected shortlist to be sorted by fitScore desc"
);
assert.equal(result.preferences.priority, "safety");
assert.equal(result.recommendationTrace.deterministic, true);
assert.ok(Array.isArray(result.shortlist[0].scoreTrace.contributions), "expected per-car score trace");
assert.ok(result.shortlist[0].scoreTrace.contributions.length >= 5, "expected detailed contribution trace");

const budgetPenaltyScenario = recommendCars(cars, {
  budgetLakh: 8,
  bodyStyle: "any",
  fuel: "any",
  transmission: "any",
  familySize: 5,
  priority: "features",
  useCase: "mixed",
  mustHaveSafety: false
});

const rankedCars = [...budgetPenaltyScenario.shortlist, ...budgetPenaltyScenario.alternatives];
assert.ok(
  rankedCars.some((car) => car.priceLakh > budgetPenaltyScenario.preferences.budgetLakh),
  "expected over-budget cars to be penalized but still rankable"
);

console.log("Smoke test passed.");
