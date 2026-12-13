import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { hi } from "./hi";
import { kn } from "./kn";

export type { Messages };

export const MESSAGES: Record<Locale, Messages> = { en, hi, kn };
