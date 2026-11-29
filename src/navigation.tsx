import DashboardIcon from "@mui/icons-material/Dashboard";
import GridViewIcon from "@mui/icons-material/GridView";
import PeopleIcon from "@mui/icons-material/People";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import type { ReactNode } from "react";

import type { Role } from "./types";

export interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
  /** If set, only these roles see the link. Omitted = everyone. */
  roles?: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Map", path: "/", icon: <GridViewIcon /> },
  { label: "Shuttle", path: "/shuttle", icon: <PrecisionManufacturingIcon /> },
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: <DashboardIcon />,
    roles: ["AUDITOR", "ADMIN"],
  },
  { label: "Users", path: "/users", icon: <PeopleIcon />, roles: ["ADMIN"] },
];

export function visibleNavItems(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}
