"use client";

import { SavedTrip, STORAGE_KEY } from "@/lib/accounts/savedData";
import { useStored } from "../../explore/useStored";

const NONE: SavedTrip[] = [];
const isTrips = (v: unknown): v is SavedTrip[] => SavedTrip.array().safeParse(v).success;

/** Saved trips, newest first. */
export const useTrips = () => useStored<SavedTrip[]>(STORAGE_KEY.trips, NONE, isTrips);
