import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { hi } from "./hi";
import { kn } from "./kn";
import { mr } from "./mr";
import { ta } from "./ta";
import { te } from "./te";

export type { Messages };

export const MESSAGES: Record<Locale, Messages> = { en, hi, kn, ta, te, mr };
