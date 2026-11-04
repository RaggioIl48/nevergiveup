// Shadowing library: real recordings (VOA Learning English, Tatoeba) cut into sentences by 01-TOOLS/SHADOWING.
import { shadowingItems } from "./shadowing-data.js";

export const SHADOW_LEVELS = ["A2", "B1", "B2"];
export const SHADOW_LICENCES = ["Public domain (VOA)", "CC BY 2.0 FR", "CC BY 4.0", "CC BY 3.0", "CC0 1.0"];
export const shadowingIndex = new Map(shadowingItems.map((item) => [item.id, item]));
export { shadowingItems };

export function levelFor(userLevel) {
  if (/^B2/.test(userLevel || "")) return "B2";
  if (/^B1/.test(userLevel || "")) return "B1";
  return "A2";
}
