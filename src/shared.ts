export const NS = "konrad.boss";
export const STATE_KEY = NS + "/state";   // metadane sceny: State
export const IMPACT = NS + "/impact";     // broadcast: ImpactMsg
export const LOCAL = NS + "/local";       // metadane lokalnego efektu: { kind, start }
export const REDUCE_KEY = NS + "/reduce"; // localStorage gracza: "1" = slabsze efekty ruchu

export type Continuous = "fisheye" | "vignette" | "wave";
export type Kind = Continuous | "impact";

export const CONTINUOUS: { id: Continuous; label: string }[] = [
  { id: "fisheye", label: "Rybie oko" },
  { id: "vignette", label: "Pulsująca ciemność" },
  { id: "wave", label: "Falowanie" },
];

/** Komu pokazac efekt. */
export interface Targets { all: boolean; ids: string[] }
export interface State {
  targets: Targets;
  strength: number;                          // 0.2 - 2
  on: Partial<Record<Continuous, boolean>>;  // efekty ciagle wlaczone przez DM-a
}
export interface ImpactMsg {
  center: { x: number; y: number } | null;   // punkt w swiecie; null = srodek ekranu
  strength: number;
  targets: Targets;
}

export const DEFAULT_STATE: State = { targets: { all: true, ids: [] }, strength: 1, on: {} };
export const isTarget = (t: Targets, me: string) => t.all || t.ids.includes(me);
export const IMPACT_DURATION = 1.3; // s
