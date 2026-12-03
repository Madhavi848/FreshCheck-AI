/**
 * Produce catalog & class mapping for FreshCheck AI.
 *
 * The current 6-class CNN dataset trains exclusively on:
 *   - Apples:  freshapples, rottenapples
 *   - Bananas: freshbanana, rottenbanana
 *   - Oranges: freshoranges, rottenoranges
 */
export const SUPPORTED_FRUITS = [
  {
    id: "apple",
    name: "Apples",
    scientificName: "Malus domestica",
    category: "Supported · 2 Classes",
    image: "/images/apple.png",
    freshClass: "freshapples",
    rottenClass: "rottenapples",
    trainStats: "1,693 fresh · 2,342 rotten",
    testStats: "395 fresh · 601 rotten",
    tagline: "Crisp cuticle sheen vs. bruising & cellular decay",
    freshWindow: "14–28 days cold storage",
    optimalTemp: "1°C – 4°C",
    cnnFocusMarkers: [
      "Epidermal gloss & micro-bruise contrast",
      "Soft brown rot lesions & skin wrinkling",
      "Stem-cavity discoloration gradients",
    ],
    description:
      "The CNN separates crisp, uniform apple skin (freshapples) from darkened bruise lesions, shriveling, and mold-spotted decay (rottenapples).",
  },
  {
    id: "banana",
    name: "Bananas",
    scientificName: "Musa acuminata",
    category: "Supported · 2 Classes",
    image: "/images/banana.png",
    freshClass: "freshbanana",
    rottenClass: "rottenbanana",
    trainStats: "1,581 fresh · 2,224 rotten",
    testStats: "381 fresh · 530 rotten",
    tagline: "Vibrant yellow/green peel vs. necrotic blackening",
    freshWindow: "4–7 days ambient",
    optimalTemp: "13°C – 15°C",
    cnnFocusMarkers: [
      "Bright carotenoid peel uniformity",
      "Heavy brown/black senescence blotches",
      "Pedicel darkening & crown breakdown",
    ],
    description:
      "Bananas transition across high-contrast peel histograms, allowing convolutional filters to distinguish firm yellow/green fruit (freshbanana) from heavily spotted or blackened spoilage (rottenbanana).",
  },
  {
    id: "orange",
    name: "Oranges",
    scientificName: "Citrus × sinensis",
    category: "Supported · 2 Classes",
    image: "/images/orange.png",
    freshClass: "freshoranges",
    rottenClass: "rottenoranges",
    trainStats: "1,466 fresh · 1,595 rotten",
    testStats: "388 fresh · 403 rotten",
    tagline: "Taut citrus flavedo zest vs. mold halos & soft rind",
    freshWindow: "14–21 days chilled",
    optimalTemp: "3°C – 7°C",
    cnnFocusMarkers: [
      "Firm oil-gland peel texture & color saturation",
      "White/green Penicillium mold patches",
      "Water-soaked sunken rind discoloration",
    ],
    description:
      "Citrus rinds keep uniform orange pigment until bruised or colonized by mold, letting the CNN separate firm zest (freshoranges) from soft discolored or moldy fruit (rottenoranges).",
  },
];

export const COMING_SOON_FRUITS = [
  {
    id: "strawberry",
    name: "Strawberries",
    image: "/images/strawberry.png",
    reason: "Coming soon — not in current 6-class training dataset",
  },
  {
    id: "mango",
    name: "Mangoes",
    image: "/images/mango.png",
    reason: "Coming soon — not in current 6-class training dataset",
  },
  {
    id: "avocado",
    name: "Avocados",
    image: "/images/avocado.png",
    reason: "Coming soon — not in current 6-class training dataset",
  },
];

const CLASS_DISPLAY_MAP = {
  freshapples: { fruit: "Apples", freshness: "Fresh", isFresh: true },
  rottenapples: { fruit: "Apples", freshness: "Rotten", isFresh: false },
  freshbanana: { fruit: "Bananas", freshness: "Fresh", isFresh: true },
  rottenbanana: { fruit: "Bananas", freshness: "Rotten", isFresh: false },
  freshoranges: { fruit: "Oranges", freshness: "Fresh", isFresh: true },
  rottenoranges: { fruit: "Oranges", freshness: "Rotten", isFresh: false },
};

/**
 * Format raw backend class keys (e.g., "freshapples") into clean display fields
 * while preserving the exact raw label returned by the API.
 */
export function formatClassLabel(rawLabel) {
  const key = String(rawLabel || "").trim().toLowerCase();
  if (CLASS_DISPLAY_MAP[key]) {
    return {
      ...CLASS_DISPLAY_MAP[key],
      displayName: `${CLASS_DISPLAY_MAP[key].freshness} ${CLASS_DISPLAY_MAP[key].fruit}`,
      rawLabel,
    };
  }
  return {
    fruit: rawLabel || "Unknown",
    freshness: "Classified",
    isFresh: !key.includes("rotten"),
    displayName: rawLabel || "Unknown",
    rawLabel,
  };
}
