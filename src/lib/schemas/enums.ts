import { z } from "zod";

export const City = z.enum(["bengaluru", "delhi", "mumbai", "hyderabad", "chennai", "kolkata", "jaipur", "agra", "varanasi", "goa", "mysuru", "pune", "kochi", "udaipur", "amritsar", "rishikesh", "puducherry", "ahmedabad", "lucknow", "chandigarh", "ooty", "shimla", "manali", "darjeeling", "jodhpur", "jaisalmer", "hampi", "madurai", "thiruvananthapuram", "bhubaneswar", "guwahati", "indore", "visakhapatnam", "srinagar", "leh"]);
export const Mode = z.enum(["walk", "metro", "bus", "auto", "cab"]);
export const TimeSlot = z.enum(["early_morning", "morning_peak", "midday", "evening_peak", "night", "late_night"]);
export const Preference = z.enum(["balanced", "cheapest", "fastest", "greenest", "safest"]);
export const SafetyPref = z.enum(["standard", "high"]);
export const Language = z.enum(["en", "hi", "hinglish"]);
export const TravelStyle = z.enum(["budget", "explorer", "relaxed", "foodie", "culture"]);
export const Source = z.enum(["live", "fallback", "fixture"]);
/** "HH:MM", 24h, local IST */
export const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "expected HH:MM");
export const LatLon = z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) });

export type City = z.infer<typeof City>;
export type Mode = z.infer<typeof Mode>;
export type TimeSlot = z.infer<typeof TimeSlot>;
export type Preference = z.infer<typeof Preference>;
export type SafetyPref = z.infer<typeof SafetyPref>;
export type Language = z.infer<typeof Language>;
export type TravelStyle = z.infer<typeof TravelStyle>;
export type Source = z.infer<typeof Source>;
export type LatLon = z.infer<typeof LatLon>;
