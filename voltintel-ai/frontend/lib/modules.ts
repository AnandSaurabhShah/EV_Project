import {
  Activity,
  BatteryCharging,
  Bot,
  Building2,
  Car,
  ChartNoAxesCombined,
  ClipboardList,
  Factory,
  FileDown,
  Gauge,
  Leaf,
  Network,
  PlugZap,
  Settings,
  Shield,
  ShoppingCart,
  Siren,
  Wrench
} from "lucide-react";

export const modules = [
  { slug: "dashboard", name: "Enterprise Dashboard", icon: Gauge },
  { slug: "fleet", name: "Fleet Intelligence", icon: Car },
  { slug: "digital-twin", name: "Digital Twin Center", icon: Activity },
  { slug: "battery", name: "Battery Intelligence", icon: BatteryCharging },
  { slug: "maintenance", name: "Predictive Maintenance", icon: Wrench },
  { slug: "electrification", name: "Fleet Electrification Planner", icon: ChartNoAxesCombined },
  { slug: "procurement", name: "Procurement Intelligence", icon: ShoppingCart },
  { slug: "charging", name: "Charging Infrastructure", icon: PlugZap },
  { slug: "manufacturing", name: "Manufacturing Intelligence", icon: Factory },
  { slug: "supply-chain", name: "Supply Chain Intelligence", icon: Network },
  { slug: "carbon", name: "Carbon Intelligence", icon: Leaf },
  { slug: "sustainability", name: "Sustainability Intelligence", icon: Building2 },
  { slug: "executive", name: "Executive Decision Center", icon: ClipboardList },
  { slug: "copilot", name: "AI Copilot", icon: Bot },
  { slug: "reports", name: "Reports & Analytics", icon: FileDown },
  { slug: "simulation", name: "Simulation Console", icon: Siren },
  { slug: "admin", name: "Administration", icon: Shield },
  { slug: "settings", name: "Settings", icon: Settings }
];

export const roles = [
  "Administrator",
  "Executive",
  "Fleet Manager",
  "Maintenance Manager",
  "Supply Chain Manager",
  "Manufacturing Manager",
  "Battery Engineer",
  "Sustainability Officer",
  "Technician",
  "Viewer"
];

