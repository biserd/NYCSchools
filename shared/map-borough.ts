export const MAP_BOROUGH_OPTIONS = [
  { value: "all", label: "All Boroughs" },
  { value: "bronx", label: "Bronx" },
  { value: "brooklyn", label: "Brooklyn" },
  { value: "manhattan", label: "Manhattan" },
  { value: "queens", label: "Queens" },
  { value: "staten-island", label: "Staten Island" },
] as const;

export type MapBorough = (typeof MAP_BOROUGH_OPTIONS)[number]["value"];
type Borough = Exclude<MapBorough, "all">;

const boroughByCode: Record<string, Borough> = {
  x: "bronx", k: "brooklyn", m: "manhattan", q: "queens", r: "staten-island",
};

function boroughFromValue(value: string | null | undefined): Borough | undefined {
  const key = value?.trim().toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, "-");
  if (!key) return undefined;
  if (/^[xkmqr]$/.test(key)) return boroughByCode[key];
  const match = MAP_BOROUGH_OPTIONS.find(option => option.value === key && option.value !== "all");
  return match?.value as Borough | undefined;
}

export function parseMapBorough(value: string | null | undefined): MapBorough {
  return boroughFromValue(value) ?? "all";
}

export function matchesMapBorough(selected: MapBorough, value: string | null | undefined, publicSchoolDbn?: string): boolean {
  if (selected === "all") return true;
  // NYCPS DBNs encode borough in the third position. Only public school
  // records use this fallback; a private or early-childhood ID is not a DBN.
  const code = publicSchoolDbn?.trim().match(/^\d{2}([xkmqr])\d{3}$/i)?.[1];
  return (boroughFromValue(value) ?? boroughFromValue(code)) === selected;
}

export function mapBoroughForDistrict(value: string): Borough | undefined {
  if (!/^\d{1,2}$/.test(value)) return undefined;
  const district = Number(value);
  if (district >= 1 && district <= 6) return "manhattan";
  if (district >= 7 && district <= 12) return "bronx";
  if ((district >= 13 && district <= 23) || district === 32) return "brooklyn";
  if (district >= 24 && district <= 30) return "queens";
  if (district === 31) return "staten-island";
  return undefined;
}

export function compatibleMapDistrict(borough: MapBorough, district: string | null): string {
  if (!district || district === "all") return "all";
  return borough === "all" || mapBoroughForDistrict(district) === borough ? district : "all";
}
