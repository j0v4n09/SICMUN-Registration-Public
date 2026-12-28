export type RegistrationPath = "independent" | "school";

export function isRegistrationPath(value: string): value is RegistrationPath {
  return value === "independent" || value === "school";
}
