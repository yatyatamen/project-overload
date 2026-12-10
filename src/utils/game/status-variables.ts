export const STATUS_VARIABLES = [
  { key: "power_grid", publicKey: "powerGrid", label: "Power Grid" },
  { key: "network_integrity", publicKey: "networkIntegrity", label: "Network Integrity" },
  { key: "infection_index", publicKey: "infectionIndex", label: "Infection Index" },
  { key: "city_stability", publicKey: "cityStability", label: "City Stability" },
] as const;

export const DOCUMENTED_INITIAL_STATUS_VALUES = {
  power_grid: "60%",
  network_integrity: "65%",
  infection_index: "35%",
  city_stability: "70%",
} as const;

export type StatusVariableKey = (typeof STATUS_VARIABLES)[number]["key"];

export function isStatusVariableKey(value: unknown): value is StatusVariableKey {
  return STATUS_VARIABLES.some((variable) => variable.key === value);
}
