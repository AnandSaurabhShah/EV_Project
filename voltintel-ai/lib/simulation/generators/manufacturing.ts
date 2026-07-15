import { calculateCpk } from "@/lib/analytics/spc";

export function manufacturingControl(mean: number, deviation: number) {
  return calculateCpk(mean, deviation, 48, 53);
}
