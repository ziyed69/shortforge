export type AccessTier = "trial" | "creator";

export type ViralPack = {
  hooks: string[];
  script: string;
  captions: string[];
  hashtags: string[];
  structure: { second: string; visual: string; text: string }[];
  viralityScore: number;
  tips: string[];
};
