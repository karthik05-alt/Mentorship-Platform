export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

export const responseBand = (hours: number) =>
  hours <= 12 ? "Fast" : hours <= 48 ? "Moderate" : "Delayed";
