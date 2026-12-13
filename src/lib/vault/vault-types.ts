export interface GlossaryEntry {
  id: string;
  term: string;
  topic: string;
  definition: string;
  whyItMatters: string;
}

export interface VaultSection {
  heading: string;
  paragraphs?: string[];
  steps?: string[];
}

export interface VaultMethodGuide {
  slug: string;
  title: string;
  topic: string;
  blurb: string;
  readMins: number;
  intro: string;
  sections: VaultSection[];
  mistakes: string[];
  bottomLine: string;
  warning?: boolean;
}
