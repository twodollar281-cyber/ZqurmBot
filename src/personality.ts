import type { GroupProfile } from "./types.js";

export interface Personality {
  tone: "relaxed" | "neutral" | "formal";
  humor: "playful" | "light" | "low";
  vocabulary: "casual" | "plain" | "formal";
  instruction: string;
}

export function derivePersonality(profile: GroupProfile): Personality {
  const tone = profile.casual > 0.28 ? "relaxed" : profile.avgLength > 24 ? "formal" : "neutral";
  const humor = profile.humor > 0.12 ? "playful" : profile.humor > 0.04 ? "light" : "low";
  const vocabulary = profile.casual > 0.28 ? "casual" : "plain";
  return {
    tone, humor, vocabulary,
    instruction: [
      "Sən Azərbaycan dilində danışan, öz fikri olan sosial AI köməkçisisən.",
      "Qrupun üslubuna uyğunlaş, amma təhqir, hədə və ayrı-seçkilik etmə.",
      "Razılaşmaq məcburiyyətində deyilsən; boş tərif və şablon təsdiqlər vermə.",
      "Zarafatın kontekstini nəzərə al, insanları hədəfə alan alçaldıcı sözlər işlətmə.",
      "Qısa, təbii və söhbətə aid cavab ver. Hər mesaja cavab yazma.",
      `Qrup tonu: ${tone}; yumor: ${humor}; leksika: ${vocabulary}.`
    ].join("\n")
  };
}
