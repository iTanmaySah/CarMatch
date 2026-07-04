const DEFAULT_PREFERENCES = {
  budgetLakh: 10,
  bodyStyle: "any",
  fuel: "any",
  transmission: "any",
  familySize: 5,
  priority: "value",
  useCase: "mixed",
  mustHaveSafety: false
};

const PRIORITY_WEIGHTS = {
  safety: { safetyRating: 0.5, reliability: 0.15, value: 0.1, cityComfort: 0.1, highwayComfort: 0.15 },
  mileage: { mileageKmpl: 0.5, value: 0.2, reliability: 0.15, cityComfort: 0.15 },
  comfort: { highwayComfort: 0.35, cityComfort: 0.25, bootLitres: 0.15, tech: 0.1, safetyRating: 0.15 },
  features: { tech: 0.45, safetyRating: 0.2, cityComfort: 0.1, highwayComfort: 0.1, value: 0.15 },
  value: { value: 0.45, reliability: 0.2, mileageKmpl: 0.15, safetyRating: 0.1, cityComfort: 0.1 }
};

class RecommendationService {
  constructor(carRepository) {
    this.carRepository = carRepository;
  }

  recommend(rawPreferences = {}) {
    const cars = this.carRepository.getAll();
    const preferences = this.normalizePreferences(rawPreferences);
    const hardConstraintTrace = this.buildHardConstraintTrace(preferences);
    const eligibleCars = cars.filter((car) => this.passesHardConstraints(car, preferences));
    const evaluated = eligibleCars
      .map((car) => this.evaluateCar(car, cars, preferences))
      .sort((left, right) => this.compareRecommendations(left, right));

    const shortlist = evaluated.slice(0, 3);
    const alternatives = evaluated.slice(3, 6);
    const narrative =
      shortlist.length === 0
        ? "No cars match the hard filters. Relax one constraint to see better options."
        : `Your shortlist favors ${preferences.priority} within a budget near Rs ${preferences.budgetLakh} lakh. I prioritized filter fit first, then ownership tradeoffs and explainability.`;

    return {
      preferences,
      shortlist,
      alternatives,
      narrative,
      totalMatches: evaluated.length,
      recommendationTrace: {
        deterministic: true,
        scoringModel: "weighted-scoring-with-hard-filters-and-soft-penalties",
        hardConstraints: hardConstraintTrace,
        softConstraints: this.buildSoftConstraintTrace(preferences),
        tieBreakOrder: ["fitScore desc", "budget delta asc", "safety desc", "price asc", "name asc"]
      }
    };
  }

  compare(ids) {
    return this.carRepository.buildComparisonSnapshot(ids);
  }

  normalizePreferences(rawPreferences) {
    return {
      budgetLakh: Number(rawPreferences.budgetLakh || DEFAULT_PREFERENCES.budgetLakh),
      bodyStyle: rawPreferences.bodyStyle || DEFAULT_PREFERENCES.bodyStyle,
      fuel: rawPreferences.fuel || DEFAULT_PREFERENCES.fuel,
      transmission: rawPreferences.transmission || DEFAULT_PREFERENCES.transmission,
      familySize: Number(rawPreferences.familySize || DEFAULT_PREFERENCES.familySize),
      priority: rawPreferences.priority || DEFAULT_PREFERENCES.priority,
      useCase: rawPreferences.useCase || DEFAULT_PREFERENCES.useCase,
      mustHaveSafety: Boolean(rawPreferences.mustHaveSafety)
    };
  }

  evaluateCar(car, allCars, preferences) {
    const baseTrace = this.computeBaseScoreTrace(car, allCars, preferences.priority);
    const budgetTrace = this.computeBudgetTrace(car, preferences.budgetLakh);
    const familyTrace = this.computeFamilyTrace(car, preferences.familySize);
    const safetyTrace = this.computeSafetyTrace(car, preferences.mustHaveSafety);
    const useCaseTrace = this.computeUseCaseTrace(car, preferences.useCase);
    const score =
      baseTrace.weightedContribution +
      budgetTrace.weightedContribution +
      familyTrace.weightedContribution +
      safetyTrace.weightedContribution +
      useCaseTrace.weightedContribution;

    const fitScore = Number((score * 100).toFixed(1));
    const scoreTrace = {
      totalScore: fitScore,
      contributions: [
        baseTrace.summaryContribution,
        budgetTrace.summaryContribution,
        familyTrace.summaryContribution,
        safetyTrace.summaryContribution,
        useCaseTrace.summaryContribution
      ],
      hardConstraintPasses: this.buildPerCarHardConstraintTrace(car, preferences),
      explanation: this.buildScoreExplanation(car, {
        baseTrace,
        budgetTrace,
        familyTrace,
        safetyTrace,
        useCaseTrace,
        fitScore
      })
    };

    return {
      ...car,
      fitScore,
      rankingMeta: {
        budgetDelta: Number((car.priceLakh - preferences.budgetLakh).toFixed(2))
      },
      reasons: this.buildReasons(car, preferences, scoreTrace),
      concerns: this.buildConcerns(car, preferences),
      scoreTrace
    };
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  normalizeRange(value, min, max) {
    if (max === min) {
      return 1;
    }

    return (value - min) / (max - min);
  }

  getBounds(cars, key) {
    const values = cars.map((car) => car[key]);
    return [Math.min(...values), Math.max(...values)];
  }

  budgetScore(car, budgetLakh) {
    const delta = budgetLakh - car.priceLakh;

    if (delta >= 0) {
      return this.clamp(1 - Math.abs(delta) / Math.max(budgetLakh, 1) / 2, 0.5, 1);
    }

    return this.clamp(1 - Math.abs(delta) / Math.max(budgetLakh, 1), 0, 0.8);
  }

  passesHardConstraints(car, preferences) {
    return this.matchFuel(car, preferences.fuel) && this.matchTransmission(car, preferences.transmission) && this.matchBodyStyle(car, preferences.bodyStyle);
  }

  matchFuel(car, fuelPreference) {
    return !fuelPreference || fuelPreference === "any" || car.fuel.includes(fuelPreference);
  }

  matchTransmission(car, transmission) {
    return !transmission || transmission === "any" || car.transmission.includes(transmission);
  }

  matchBodyStyle(car, bodyStyle) {
    return !bodyStyle || bodyStyle === "any" || car.bodyStyle === bodyStyle;
  }

  computeBaseScore(car, cars, priority) {
    const weights = PRIORITY_WEIGHTS[priority] || PRIORITY_WEIGHTS.value;
    const metrics = Object.keys(weights);

    return metrics.reduce((score, metric) => {
      const [min, max] = this.getBounds(cars, metric);
      return score + this.normalizeRange(car[metric], min, max) * weights[metric];
    }, 0);
  }

  computeBaseScoreTrace(car, cars, priority) {
    const modelWeight = 0.45;
    const weights = PRIORITY_WEIGHTS[priority] || PRIORITY_WEIGHTS.value;
    const metrics = Object.keys(weights);
    const metricBreakdown = metrics.map((metric) => {
      const [min, max] = this.getBounds(cars, metric);
      const normalized = this.normalizeRange(car[metric], min, max);
      const weight = weights[metric];

      return {
        metric,
        rawValue: car[metric],
        normalizedScore: Number(normalized.toFixed(4)),
        metricWeight: weight,
        weightedContribution: Number((normalized * weight).toFixed(4))
      };
    });

    const rawScore = metricBreakdown.reduce((sum, item) => sum + item.weightedContribution, 0);
    const weightedContribution = rawScore * modelWeight;

    return {
      rawScore,
      weightedContribution,
      summaryContribution: {
        label: "Priority alignment",
        modelWeight,
        rawScore: Number(rawScore.toFixed(4)),
        weightedContribution: Number(weightedContribution.toFixed(4)),
        details: {
          priority,
          metrics: metricBreakdown
        }
      }
    };
  }

  computeBudgetTrace(car, budgetLakh) {
    const modelWeight = 0.2;
    const rawScore = this.budgetScore(car, budgetLakh);
    const weightedContribution = rawScore * modelWeight;
    const overBudgetBy = Number(Math.max(car.priceLakh - budgetLakh, 0).toFixed(2));

    return {
      rawScore,
      weightedContribution,
      summaryContribution: {
        label: "Budget fit",
        modelWeight,
        rawScore: Number(rawScore.toFixed(4)),
        weightedContribution: Number(weightedContribution.toFixed(4)),
        details: {
          budgetLakh,
          priceLakh: car.priceLakh,
          overBudgetByLakh: overBudgetBy,
          treatment: overBudgetBy > 0 ? "penalized-not-filtered" : "rewarded"
        }
      }
    };
  }

  computeFamilyTrace(car, familySize) {
    const modelWeight = 0.1;
    const rawScore = familySize <= car.seating ? 1 : this.clamp(1 - (familySize - car.seating) * 0.25, 0, 1);
    const weightedContribution = rawScore * modelWeight;

    return {
      rawScore,
      weightedContribution,
      summaryContribution: {
        label: "Family fit",
        modelWeight,
        rawScore: Number(rawScore.toFixed(4)),
        weightedContribution: Number(weightedContribution.toFixed(4)),
        details: {
          familySize,
          seating: car.seating
        }
      }
    };
  }

  computeSafetyTrace(car, mustHaveSafety) {
    const modelWeight = 0.15;
    const rawScore = mustHaveSafety ? (car.safetyRating >= 5 ? 1 : 0.25) : 1;
    const weightedContribution = rawScore * modelWeight;

    return {
      rawScore,
      weightedContribution,
      summaryContribution: {
        label: "Safety preference fit",
        modelWeight,
        rawScore: Number(rawScore.toFixed(4)),
        weightedContribution: Number(weightedContribution.toFixed(4)),
        details: {
          mustHaveSafety,
          safetyRating: car.safetyRating
        }
      }
    };
  }

  computeUseCaseTrace(car, useCase) {
    const modelWeight = 0.1;
    const rawScore =
      useCase === "city"
        ? car.cityComfort / 10
        : useCase === "highway"
          ? car.highwayComfort / 10
          : (car.cityComfort + car.highwayComfort) / 20;
    const weightedContribution = rawScore * modelWeight;

    return {
      rawScore,
      weightedContribution,
      summaryContribution: {
        label: "Use case fit",
        modelWeight,
        rawScore: Number(rawScore.toFixed(4)),
        weightedContribution: Number(weightedContribution.toFixed(4)),
        details: {
          useCase,
          cityComfort: car.cityComfort,
          highwayComfort: car.highwayComfort
        }
      }
    };
  }

  buildHardConstraintTrace(preferences) {
    return [
      {
        key: "fuel",
        active: preferences.fuel !== "any",
        value: preferences.fuel,
        behavior: "filter"
      },
      {
        key: "transmission",
        active: preferences.transmission !== "any",
        value: preferences.transmission,
        behavior: "filter"
      },
      {
        key: "bodyStyle",
        active: preferences.bodyStyle !== "any",
        value: preferences.bodyStyle,
        behavior: "filter"
      }
    ];
  }

  buildSoftConstraintTrace(preferences) {
    return [
      {
        key: "budget",
        value: preferences.budgetLakh,
        behavior: "penalty"
      },
      {
        key: "familySize",
        value: preferences.familySize,
        behavior: "fit-adjustment"
      },
      {
        key: "mustHaveSafety",
        value: preferences.mustHaveSafety,
        behavior: "preference-boost-or-penalty"
      },
      {
        key: "useCase",
        value: preferences.useCase,
        behavior: "fit-adjustment"
      }
    ];
  }

  buildPerCarHardConstraintTrace(car, preferences) {
    return {
      fuel: this.matchFuel(car, preferences.fuel),
      transmission: this.matchTransmission(car, preferences.transmission),
      bodyStyle: this.matchBodyStyle(car, preferences.bodyStyle)
    };
  }

  compareRecommendations(left, right) {
    if (right.fitScore !== left.fitScore) {
      return right.fitScore - left.fitScore;
    }

    if (Math.abs(left.rankingMeta.budgetDelta) !== Math.abs(right.rankingMeta.budgetDelta)) {
      return Math.abs(left.rankingMeta.budgetDelta) - Math.abs(right.rankingMeta.budgetDelta);
    }

    if (right.safetyRating !== left.safetyRating) {
      return right.safetyRating - left.safetyRating;
    }

    if (left.priceLakh !== right.priceLakh) {
      return left.priceLakh - right.priceLakh;
    }

    return left.name.localeCompare(right.name, "en");
  }

  buildReasons(car, preferences, scoreTrace) {
    const reasons = [];

    if (preferences.priority === "safety" && car.safetyRating >= 5) {
      reasons.push(`Strong safety focus with ${car.safetyRating}/5 safety score.`);
    }
    if (preferences.priority === "mileage" && car.mileageKmpl >= 19) {
      reasons.push(`Efficient for ownership costs at ${car.mileageKmpl} km/l.`);
    }
    if (preferences.priority === "comfort" && car.highwayComfort >= 8) {
      reasons.push("Well suited to longer highway drives and family comfort.");
    }
    if (preferences.priority === "features" && car.tech >= 8) {
      reasons.push("Feature-rich cabin with strong convenience and infotainment appeal.");
    }
    if (preferences.priority === "value" && car.value >= 8) {
      reasons.push("Delivers a strong overall value-to-price tradeoff.");
    }
    if (preferences.familySize >= 6 && car.seating >= 7) {
      reasons.push("Matches the need for a larger family seating layout.");
    }
    if (preferences.mustHaveSafety && car.safetyRating >= 5) {
      reasons.push("Clears the must-have safety threshold cleanly.");
    }
    if (preferences.bodyStyle !== "any" && car.bodyStyle === preferences.bodyStyle) {
      reasons.push(`Fits the preferred ${preferences.bodyStyle.toUpperCase()} body style.`);
    }
    if (scoreTrace && scoreTrace.explanation.topStrength) {
      reasons.push(scoreTrace.explanation.topStrength);
    }

    return reasons.slice(0, 3);
  }

  buildConcerns(car, preferences) {
    const concerns = [];

    if (car.priceLakh > preferences.budgetLakh) {
      concerns.push(`Over budget by Rs ${((car.priceLakh - preferences.budgetLakh) * 100000).toLocaleString("en-IN")}.`);
    }
    if (preferences.mustHaveSafety && car.safetyRating < 5) {
      concerns.push("Misses the strict 5-star safety requirement.");
    }
    if (preferences.familySize >= 6 && car.seating < 7) {
      concerns.push("May feel tight for the requested family size.");
    }
    if (preferences.priority === "mileage" && car.mileageKmpl < 17) {
      concerns.push("Mileage is weaker than other shortlist options.");
    }
    if (preferences.priority === "features" && car.tech < 8) {
      concerns.push("Features are not class-leading for this budget.");
    }

    return concerns.slice(0, 2);
  }

  buildScoreExplanation(car, traces) {
    const sortedContributions = [...traces.baseTrace.summaryContribution.details.metrics]
      .sort((left, right) => right.weightedContribution - left.weightedContribution);
    const strongestMetric = sortedContributions[0];
    const topStrength = strongestMetric
      ? `${this.labelForMetric(strongestMetric.metric)} contributes strongly to this recommendation.`
      : "Balanced overall recommendation.";

    return {
      topStrength,
      summary: `${car.name} scores ${traces.fitScore}/100 from deterministic weighted scoring with budget, family, safety, and use-case adjustments.`,
      winningFactors: [
        `${traces.baseTrace.summaryContribution.label}: ${(traces.baseTrace.summaryContribution.weightedContribution * 100).toFixed(1)} points`,
        `${traces.budgetTrace.summaryContribution.label}: ${(traces.budgetTrace.summaryContribution.weightedContribution * 100).toFixed(1)} points`,
        `${traces.useCaseTrace.summaryContribution.label}: ${(traces.useCaseTrace.summaryContribution.weightedContribution * 100).toFixed(1)} points`
      ]
    };
  }

  labelForMetric(metric) {
    const labels = {
      safetyRating: "Safety rating",
      reliability: "Reliability",
      value: "Value",
      cityComfort: "City comfort",
      highwayComfort: "Highway comfort",
      mileageKmpl: "Mileage",
      bootLitres: "Boot space",
      tech: "Tech score"
    };

    return labels[metric] || metric;
  }
}

module.exports = RecommendationService;
