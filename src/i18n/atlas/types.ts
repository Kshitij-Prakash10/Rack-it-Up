/** Translated Explore India atlas text for one language. Arrays run parallel to data/india/atlas.json. */
export interface StateText {
  capital: string;
  tagline: string;
  famousFor: string[];
  foods: string[];
  festivals: string[];
  funFact: string;
  tip: string | null;
  /** [name, blurb] for each city, in atlas order. */
  cities: [string, string][];
}

export interface AtlasText {
  /** Language names as the atlas spells them in English → this language. */
  langs: Record<string, string>;
  /** The word in "(snow: Dec–Feb)" inside best-time strings. */
  snow: string;
  /** Keyed by atlas state id. */
  states: Record<string, StateText>;
}
