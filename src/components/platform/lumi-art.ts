import egg from "../../../public/pets/lumi/lumi-egg-v2.png";
import cub from "../../../public/pets/lumi/lumi-cub-v2.png";
import crescent from "../../../public/pets/lumi/lumi-crescent-v2.png";
import nebula from "../../../public/pets/lumi/lumi-nebula-v2.png";
import guardian from "../../../public/pets/lumi/lumi-guardian-v2.png";

export const LUMI_ART = [egg, cub, crescent, nebula, guardian] as const;
export const LUMI_PALETTES = [
  { light: "#b7baff", glow: "#8c8cff", name: "STELLAR EGG" },
  { light: "#b1dcff", glow: "#6aafff", name: "FIRST LIGHT" },
  { light: "#d4c0ff", glow: "#a785ec", name: "CRESCENT EXPLORER" },
  { light: "#e3c8ff", glow: "#be87d9", name: "NEBULA VOYAGER" },
  { light: "#ffe5b1", glow: "#dfad61", name: "MILKY WAY GUARDIAN" },
] as const;

export type PetPose =
  | "idle"
  | "pet"
  | "feed"
  | "play"
  | "train"
  | "rest"
  | "explore"
  | "evolve";
export type PetReaction = { pose: PetPose; id: number; text: string };
