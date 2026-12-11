// The score scale of the level test, safe for the browser. It follows the one ETS uses for the TOEFL iBT since
// 21 January 2026: 1 to 6 in half points, the overall score is the mean of the four sections, and each score has a CEFR level.
// Sources, read on 2026-12-11: ets.org/toefl/institutions/ibt/compare-scores.html and
// ets.org/toefl/test-takers/ibt/scores/understand-scores.html
export const SECTIONS = {
  reading: { name: "Reading", icon: "BookOpen", next: { href: "#/path", text: "Read the stories and texts of your lessons" } },
  listening: { name: "Listening", icon: "Headphones", next: { href: "#/listening", text: "Train with short recordings" } },
  writing: { name: "Writing", icon: "PenLine", next: { href: "#/writing", text: "Write a short text and correct it with the coach" } },
  speaking: { name: "Speaking", icon: "Mic", next: { href: "#/speaking", text: "Answer one question a day with the coach" } },
};

// [score, CEFR level, the lowest total on the old 0-120 scale]
export const SCALE = [[6, "C2", 114], [5.5, "C1", 107], [5, "C1", 95], [4.5, "B2", 86], [4, "B2", 72], [3.5, "B1", 58], [3, "B1", 44], [2.5, "A2", 34], [2, "A2", 24], [1.5, "A1", 12], [1, "A1", 0]];
export const CAN_DO = {
  A1: "You understand and use very simple phrases about yourself and everyday things.",
  A2: "You manage simple, routine exchanges about family, shopping, work and free time.",
  B1: "You get the main points on familiar topics and can explain experiences, plans and opinions simply.",
  B2: "You follow the main ideas of complex texts and can argue a point of view in detail.",
  C1: "You understand demanding texts and implicit meaning, and express yourself fluently and precisely.",
  C2: "You understand practically everything and convey fine shades of meaning.",
};

export const toHalf = (score) => Math.min(6, Math.max(1, Math.round(score * 2) / 2));
export const cefrOf = (score) => SCALE.find(([min]) => score >= min)[1];
export function oldTotal(score) {
  const i = SCALE.findIndex(([min]) => score >= min);
  return [SCALE[i][2], i ? SCALE[i - 1][2] - 1 : 120];
}
