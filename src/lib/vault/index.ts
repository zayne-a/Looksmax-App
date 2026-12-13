import type { GlossaryEntry, VaultMethodGuide } from "./vault-types";
import { GLOSSARY_A } from "./glossary-a";
import { GLOSSARY_B } from "./glossary-b";
import { GLOSSARY_B2 } from "./glossary-b2";
import { GLOSSARY_C } from "./glossary-c";
import { GLOSSARY_C2 } from "./glossary-c2";
import { GLOSSARY_D } from "./glossary-d";
import { GLOSSARY_E } from "./glossary-e";
import { GLOSSARY_E2 } from "./glossary-e2";
import { GLOSSARY_F } from "./glossary-f";
import { GLOSSARY_F2 } from "./glossary-f2";
import { GLOSSARY_G } from "./glossary-g";
import { GLOSSARY_H } from "./glossary-h";
import { GLOSSARY_I } from "./glossary-i";
import { GLOSSARY_J } from "./glossary-j";
import { METHODS_A } from "./methods-a";
import { METHODS_B } from "./methods-b";
import { METHODS_C } from "./methods-c";
import { METHODS_D } from "./methods-d";
import { METHODS_E } from "./methods-e";

export const VAULT_GLOSSARY: GlossaryEntry[] = [
  ...GLOSSARY_A,
  ...GLOSSARY_B,
  ...GLOSSARY_B2,
  ...GLOSSARY_C,
  ...GLOSSARY_C2,
  ...GLOSSARY_D,
  ...GLOSSARY_E,
  ...GLOSSARY_E2,
  ...GLOSSARY_F,
  ...GLOSSARY_F2,
  ...GLOSSARY_G,
  ...GLOSSARY_H,
  ...GLOSSARY_I,
  ...GLOSSARY_J,
];

export const VAULT_METHODS: VaultMethodGuide[] = [
  ...METHODS_A,
  ...METHODS_B,
  ...METHODS_C,
  ...METHODS_D,
  ...METHODS_E,
];

export const VAULT_TOPICS: string[] = [
  "CORE LOOKSMAXXING TERMS",
  "PSL TIERS AND ATTRACTIVENESS SLANG",
  "FACIAL ANATOMY AND PROPORTIONS",
  "JAW, CHIN AND LOWER THIRD",
  "MIDFACE, MAXILLA AND CHEEKBONES",
  "EYES AND EYEBROWS",
  "NOSEMAXXING",
  "LIPS, PHILTRUM AND MOUTH",
  "TEETH AND SMILEMAXXING",
  "SKINMAXXING",
  "HAIRMAXXING AND HAIRLINE",
  "BEARD, MOUSTACHE AND FACIAL HAIR",
  "BODY COMPOSITION AND PHYSIQUE",
  "HEIGHT, FRAME AND POSTURE",
  "NUTRITION AND LIFESTYLEMAXXING",
  "COLOURING, STYLE AND PRESENTATION",
  "FRAGRANCE AND HYGIENE",
  "VOICE, SOCIAL PRESENCE AND AURA",
  "COSMETIC PROCEDURES AND AESTHETIC MEDICINE",
  "MEDICAL AND ORTHODONTIC OPTIMIZATION",
  "SUPPLEMENTS AND PERFORMANCE-RELATED TERMS",
  "VIRAL, EXPERIMENTAL AND CONTROVERSIAL METHODS",
  "FACIAL TRAITS AND RATING VOCABULARY",
  "ONLINE COMMUNITY SLANG AND ABBREVIATIONS",
  "TRACKING AND APP FEATURE NAMES",
  "PHOTO, IMAGE AND PRESENTATION OPTIMIZATION",
  "BODY GROOMING AND HAIR REMOVAL",
  "HANDS, NAILS AND SMALL DETAILS",
  "SCENT, CLOTHING AND PERSONAL DETAILS",
  "WELLNESS AND RECOVERY",
  "RESEARCH, EVIDENCE AND ETHICS LABELS",
  "CONTROVERSIAL OR HARMFUL ONLINE TERMS",
  "EXTRA METHODS AND SUBCATEGORIES",
  "ADDITIONAL APP TAXONOMY LABELS",
];

import { MEWING_CHAPTERS, DEBLOAT_CHAPTERS } from "./mewing";
export { MEWING_CHAPTERS, DEBLOAT_CHAPTERS };
export const VAULT_ALL_GUIDES: VaultMethodGuide[] = [...VAULT_METHODS, ...MEWING_CHAPTERS, ...DEBLOAT_CHAPTERS];
export const vaultTermById = (id: string) => VAULT_GLOSSARY.find((x) => x.id === id);
export const vaultGuideBySlug = (slug: string) => VAULT_ALL_GUIDES.find((x) => x.slug === slug);
export const topicSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
