import {
  Activity,
  BatteryCharging,
  Boxes,
  BrainCircuit,
  Building2,
  Car,
  ChartNoAxesCombined,
  ClipboardList,
  Cpu,
  Factory,
  FileBarChart,
  Leaf,
  Map,
  Network,
  PlugZap,
  Settings,
  ShieldCheck,
  Wrench
} from "lucide-react";

export type ModuleSlug =
  | "dashboard"
  | "fleet"
  | "digital-twin"
  | "battery"
  | "maintenance"
  | "electrification"
  | "procurement"
  | "charging"
  | "manufacturing"
  | "supply-chain"
  | "carbon"
  | "sustainability"
  | "executive"
  | "copilot"
  | "reports"
  | "simulation"
  | "admin"
  | "settings";

export const modules = [
  { slug: "dashboard", label: "Dashboard", resource: "dashboard", icon: Activity },
  { slug: "fleet", label: "Fleet Intelligence", resource: "fleet", icon: Car },
  { slug: "digital-twin", label: "Digital Twin Center", resource: "digital-twin", icon: Map },
  { slug: "battery", label: "Battery Intelligence", resource: "battery", icon: BatteryCharging },
  { slug: "maintenance", label: "Predictive Maintenance", resource: "maintenance", icon: Wrench },
  { slug: "electrification", label: "Fleet Electrification Planner", resource: "electrification", icon: PlugZap },
  { slug: "procurement", label: "Procurement Intelligence", resource: "procurement", icon: ClipboardList },
  { slug: "charging", label: "Charging Infrastructure", resource: "charging", icon: Cpu },
  { slug: "manufacturing", label: "Manufacturing Intelligence", resource: "manufacturing", icon: Factory },
  { slug: "supply-chain", label: "Supply Chain Intelligence", resource: "supply-chain", icon: Network },
  { slug: "carbon", label: "Carbon Intelligence", resource: "carbon", icon: Leaf },
  { slug: "sustainability", label: "Sustainability Intelligence", resource: "sustainability", icon: Boxes },
  { slug: "executive", label: "Executive Decision Center", resource: "executive", icon: ChartNoAxesCombined },
  { slug: "copilot", label: "AI Copilot", resource: "copilot", icon: BrainCircuit },
  { slug: "reports", label: "Reports & Analytics", resource: "reports", icon: FileBarChart },
  { slug: "simulation", label: "Simulation Console", resource: "simulation", icon: Building2 },
  { slug: "admin", label: "Administration", resource: "admin", icon: ShieldCheck },
  { slug: "settings", label: "Settings", resource: "settings", icon: Settings }
] as const;

export const seededRoles = [
  "Administrator",
  "Executive",
  "Fleet Manager",
  "Plant Manager",
  "Operations Manager",
  "Maintenance Manager",
  "Supply Chain Manager",
  "Manufacturing Manager",
  "Quality Engineer",
  "Battery Engineer",
  "Sustainability Officer",
  "Procurement Officer",
  "Analyst",
  "Technician",
  "Viewer"
];

export function moduleBySlug(slug: string) {
  return modules.find((moduleItem) => moduleItem.slug === slug);
}
