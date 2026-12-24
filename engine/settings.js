// Every tuning number for the learning engine lives here.
export default {
  memory: {
    startHalfLife: 0.5,        // days, for an item never seen before
    minHalfLife: 15 / 1440,    // 15 minutes
    maxHalfLife: 365,          // one year
    // How much a correct answer is worth. 1 doubles the half-life; 0.5 multiplies it by about 1.4.
    weight: { recognise: 0.5, recall: 0.8, independent: 1, hinted: 0.3 },
    wrongFactor: 0.5,          // a wrong answer halves the half-life
    dueBelow: 0.7,             // an item is "due" when its chance of recall falls below this
  },
  elo: { start: 1000, k: 24 },
  session: {
    length: 12,                                  // exercises in a lesson before mistakes are added back
    mix: { new: 0.4, due: 0.3, mistake: 0.2 },   // the rest is filled with best-matched exercises
    targetSuccess: 0.825,                        // aim for an 80-85% chance of a right answer
    maxSameTypeRun: 2,
    mistakeGap: 3,                               // a missed exercise returns after this many others
  },
  rewards: {
    xpFirstTry: 10,            // XP for an answer that was right first time
    xpCorrected: 5,            // XP for one that needed another go
    xpLesson: 10,              // XP for finishing a lesson
    dailyGoal: 50,             // default daily goal in XP; a parent can change it per person
    goalChoices: [20, 50, 100],
    freezeEvery: 7,            // a streak freeze is earned every this many days in a row
    maxFreezes: 2,
    lessonBadges: [1, 10, 50, 100, 250, 500, 1000],   // a badge at each of these numbers of different lessons finished
    bookBadges: [1, 10, 50, 100],                     // and at these numbers of library books read
  },
  family: { goalChoices: [0, 10, 20, 30, 50], weekStartsOn: 1 },   // shared weekly goal in lessons, 0 = off; the week starts on Monday (1)
  reading: { goes: 2, maxWpm: 250 },   // timed reading: how many goes, and the fastest speed that can be a real reading aloud
  fading: { recall: 0.85 },            // "fading" vowel marks: a word loses its marks once it is remembered this well
  checkpointPass: 0.8,         // share right first time that counts as ready
  backup: { remindAfterDays: 14 },
  confusion: { minCount: 2 },                    // mix-ups needed before a pair gets extra practice
};
