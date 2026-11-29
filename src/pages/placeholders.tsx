import { Typography } from "@mui/material";

// Phase 1 stubs. Real implementations arrive in later phases:
// Map + dialogs (Phase 2); Shuttle, Dashboard, Users (Phase 3).
function Stub({ title, testid }: { title: string; testid: string }) {
  return (
    <div data-testid={testid}>
      <Typography variant="h4" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary">Coming soon.</Typography>
    </div>
  );
}

export const MapPage = () => <Stub title="Warehouse map" testid="map-page" />;
export const ShuttlePage = () => <Stub title="Shuttle" testid="shuttle-page" />;
export const DashboardPage = () => <Stub title="Dashboard" testid="dashboard-page" />;
export const UsersPage = () => <Stub title="Users" testid="users-page" />;
