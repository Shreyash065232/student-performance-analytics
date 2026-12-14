// One place for risk colors and words, so every page looks the same.
export const RISK = {
  High: {
    label: "High risk",
    meaning: "Needs help soon",
    color: "#b8322a",
    badge: "bg-high-tint text-high",
  },
  Medium: {
    label: "Medium risk",
    meaning: "Keep an eye on",
    color: "#c58a00",
    badge: "bg-medium-tint text-medium",
  },
  Low: {
    label: "Low risk",
    meaning: "Doing well",
    color: "#1f7a4a",
    badge: "bg-low-tint text-low",
  },
};

export const riskFromProbability = (p) => (p < 40 ? "High" : p <= 70 ? "Medium" : "Low");
