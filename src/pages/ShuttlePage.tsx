import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";

import { api } from "../api/client";
import type { Shuttle } from "../types";

const STATUS_COLOR: Record<Shuttle["status"], "default" | "warning" | "info" | "error"> = {
  IDLE: "default",
  BUSY: "warning",
  CHARGING: "info",
  OFFLINE: "error",
};

function batteryColor(pct: number): "success" | "warning" | "error" {
  if (pct >= 50) return "success";
  if (pct >= 20) return "warning";
  return "error";
}

export default function ShuttlePage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["shuttle"],
    queryFn: api.shuttle,
    refetchInterval: 4000,
  });

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (isError || !data) {
    return <Alert severity="error">Could not load shuttle status.</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Shuttle
      </Typography>
      <Card sx={{ maxWidth: 440 }} data-testid="shuttle-card">
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6" data-testid="shuttle-identifier">
                {data.identifier}
              </Typography>
              <Chip
                label={data.status}
                color={STATUS_COLOR[data.status]}
                data-testid="shuttle-status"
              />
            </Stack>

            <Box>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                <Typography color="text.secondary">Battery</Typography>
                <Typography sx={{ fontWeight: 600 }} data-testid="shuttle-battery">
                  {data.battery_percent}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={data.battery_percent}
                color={batteryColor(data.battery_percent)}
                sx={{ height: 10, borderRadius: 5 }}
                aria-label={`battery ${data.battery_percent} percent`}
              />
            </Box>

            <Typography variant="body2" color="text.secondary" data-testid="shuttle-updated">
              Last updated: {new Date(data.updated_at).toLocaleString()}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
