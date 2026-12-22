// Every tuning number in the game lives here.
// After changing anything, run: node tests/balance.js
const BALANCE = {
  totalTurns: 240,
  electionInterval: 36,
  budgetInterval: 12,
  eventChance: 0.2,
  startIncome: 30000000,

  growth: {
    start: -15,
    baseline: 1,           // where growth settles with default policies
    reversion: 0.12,       // share of the gap to the target closed each month
    perDoubling: 3,        // target growth gained by doubling spending (lost by halving it)
    maxSpendingEffect: 6,
    industryWeight: 2
  },

  // These effects last for as long as the policy is in force; they do not stack each year.
  tax: {
    low:    { income: 0.8, growth: 1,  approval: { revolutionaries: -10, conservatives: 10 } },
    normal: { income: 1,   growth: 0,  approval: {} },
    high:   { income: 1.2, growth: -1, approval: { revolutionaries: 10, liberals: -3, conservatives: -10, nationalists: -3 } }
  },

  approval: {
    // Where each faction's approval drifts to with default policies and a flat economy
    baseline: { revolutionaries: 70, liberals: 55, conservatives: 30, nationalists: 20 },
    drift: 0.04,           // share of the gap closed each month
    fatiguePerTerm: 4,     // every faction's baseline drops this much after each re-election
    perDoubling: 4,        // approval from factions that like a portfolio when it doubles
    opposedShare: 0.5,     // factions that dislike it react this much as strongly
    maxPerPortfolio: 8,
    // Monthly change once the economy has moved one way for `trendMonths`
    trendMonths: 6,
    boom: 1, growing: 0.5, recession: -0.5, severe: -1.5,
    boomAbove: 5, severeBelow: -5
  },

  maxDeficitShare: 0.2,    // largest annual deficit, as a share of income
  bankruptcyLimit: 3,      // this many bankruptcies ends the game
  collapse: { below: 20, months: 6 }, // public approval this low for this long ends the game
  imfLoan: { monthly: 500000, months: 24 }
};
