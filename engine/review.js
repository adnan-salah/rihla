// Which exercises count as approved without a person marking each one.

/** The reviewed items an exercise is built from: the letters, words and sentences it shows or tests. */
export const partsOf = (ex) => [...new Set([...ex.tests.map((t) => t.item), ex.data.word, ex.data.sentence, ex.data.audio, ...(ex.data.passage ?? []), ...(ex.data.optionItems ?? [])].filter(Boolean))];

/** An exercise nobody has marked counts as approved once everything it is built from is approved.
 *  Practice sounds are made-up text that exists nowhere else, so a person always checks those.
 *  `statusOf(id)` gives an item's review status.
 *  shortcut: nobody looks at the wrong choices of these exercises, so a choice that is also right can slip through;
 *  a reviewer can still mark any exercise "needs fixing", which always wins. */
export const approvedByParts = (ex, statusOf) => ex.review.status === 'unreviewed' && !ex.data.practice && partsOf(ex).every((id) => statusOf(id) === 'approved');
