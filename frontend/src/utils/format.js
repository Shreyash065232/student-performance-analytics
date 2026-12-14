export const percent = (value, digits = 1) =>
  value === null || value === undefined ? "-" : `${Number(value).toFixed(digits).replace(/\.0$/, "")}%`;

export const number = (value, digits = 1) =>
  value === null || value === undefined ? "-" : Number(value).toFixed(digits).replace(/\.0$/, "");

export const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export const formatDate = (iso) =>
  new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
