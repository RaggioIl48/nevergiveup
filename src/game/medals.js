// Medals and stars of the Digital Culture game. Nothing is stored: a medal is read from how many different
// questions of a category the learner has answered right, which the server already counts.
export const MEDALS = [
  { name: "Bronze", need: 10 },
  { name: "Silver", need: 30 },
  { name: "Gold", need: 60 },
];

// 0 = no medal yet, 1 = bronze, 2 = silver, 3 = gold.
export const medalOf = (right) => MEDALS.filter((m) => right >= m.need).length;
export const medalName = (level) => (level > 0 ? MEDALS[level - 1].name : "No medal yet");
// The medal that comes next, or null when the learner has them all.
export const nextMedal = (right) => MEDALS.find((m) => right < m.need) || null;

// Stars for a finished round: 3 for 90 % or more, 2 for 70 %, 1 for 40 %, otherwise none.
export function starsFor(correct, total) {
  if (!total) return 0;
  const share = correct / total;
  return share >= 0.9 ? 3 : share >= 0.7 ? 2 : share >= 0.4 ? 1 : 0;
}

// The medals won between two readings of the same stats: [{ id, level }] for each category that went up.
export function newMedals(before, after) {
  const was = new Map((before || []).map((c) => [c.id, medalOf(c.right)]));
  return (after || []).filter((c) => medalOf(c.right) > (was.get(c.id) ?? 0)).map((c) => ({ id: c.id, level: medalOf(c.right) }));
}
