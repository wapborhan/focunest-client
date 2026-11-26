import { en } from "./en";
import { bn } from "./bn";

export const MESSAGES = { en, bn };

export function getMessages(lang) {
  return lang === "bn" ? bn : en;
}
