export const CATEGORIES = [
  { value: "concert", label: "Concert", color: "#ff5c8a" },
  { value: "conference", label: "Conference", color: "#5b3df5" },
  { value: "sports", label: "Sports", color: "#12b896" },
  { value: "theatre", label: "Theatre", color: "#ffd23f" },
  { value: "comedy", label: "Comedy", color: "#ff8a3d" },
  { value: "festival", label: "Festival", color: "#2fa8ff" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];

export const categoryMeta = (category: Category) =>
  CATEGORIES.find((item) => item.value === category) ?? CATEGORIES[0];

export const LOW_SEATS_THRESHOLD = 10;
