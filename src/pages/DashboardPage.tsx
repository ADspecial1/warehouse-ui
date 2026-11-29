import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { api } from "../api/client";

function StatCard({ label, value, testid }: { label: string; value: string; testid: string }) {
  return (
    <Card>
      <CardContent>
        <Typography color="text.secondary" variant="body2">
          {label}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700 }} data-testid={testid}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: api.dashboard,
    refetchInterval: 8000,
  });

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (isError || !data) {
    return <Alert severity="error">Could not load the dashboard.</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <StatCard label="Occupied" value={String(data.occupied)} testid="stat-occupied" />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Free" value={String(data.free)} testid="stat-free" />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            label="Occupancy"
            value={`${data.occupancy_percent}%`}
            testid="stat-occupancy"
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            label="Total quantity"
            value={String(data.total_quantity_in_stock)}
            testid="stat-quantity"
          />
        </Grid>
      </Grid>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6">7-day occupancy history</Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom data-testid="history-caption">
          Each day shows pallets in stock at 23:59 (Asia/Kolkata); today reflects the
          current live count. History is derived from pallet records, so it always
          matches the live map.
        </Typography>
        <Box sx={{ width: "100%", height: 300 }} data-testid="history-chart">
          <ResponsiveContainer>
            <BarChart data={data.history} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(5)} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied" stackId="a" fill="#ef5350" name="Occupied" />
              <Bar dataKey="free" stackId="a" fill="#66bb6a" name="Free" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Typography variant="h6" gutterBottom>
            Occupancy by row
          </Typography>
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Row</TableCell>
                  <TableCell align="right">Occupied</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody data-testid="occupancy-by-row">
                {data.occupancy_by_row.map((r) => (
                  <TableRow key={r.row}>
                    <TableCell>{r.row}</TableCell>
                    <TableCell align="right">{r.occupied}</TableCell>
                    <TableCell align="right">{r.total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>

        <Grid item xs={12} md={8}>
          <Typography variant="h6" gutterBottom>
            Oldest pallets in stock
          </Typography>
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Pallet</TableCell>
                  <TableCell>Item</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Loaded at</TableCell>
                </TableRow>
              </TableHead>
              <TableBody data-testid="oldest-pallets">
                {data.oldest_pallets.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.pallet_number}</TableCell>
                    <TableCell>{p.item_name}</TableCell>
                    <TableCell align="right">{p.quantity}</TableCell>
                    <TableCell>{p.location_code}</TableCell>
                    <TableCell>{new Date(p.loaded_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>

        <Grid item xs={12}>
          <Typography variant="h6" gutterBottom>
            Recent movements
          </Typography>
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>When</TableCell>
                  <TableCell>Event</TableCell>
                  <TableCell>Pallet</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>By</TableCell>
                </TableRow>
              </TableHead>
              <TableBody data-testid="recent-events">
                {data.recent_events.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>{new Date(e.created_at).toLocaleString()}</TableCell>
                    <TableCell>{e.event_type}</TableCell>
                    <TableCell>{e.pallet_number}</TableCell>
                    <TableCell>{e.location_code}</TableCell>
                    <TableCell>{e.user ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>
    </Box>
  );
}
