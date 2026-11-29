import { Box, Stack, Typography } from "@mui/material";

import type { Location } from "../types";

const COLUMNS = ["A", "B", "C", "D", "E"];
const ROWS = [1, 2, 3, 4, 5];

type CellState = "free" | "occupied" | "transfer";

function cellState(loc: Location): CellState {
  if (loc.is_transfer_point) return "transfer";
  return loc.is_occupied ? "occupied" : "free";
}

// Colour tokens per state (background / border / text), tuned for contrast.
const STATE_STYLE: Record<CellState, { bg: string; border: string; fg: string }> = {
  free: { bg: "#e8f5e9", border: "#66bb6a", fg: "#1b5e20" },
  occupied: { bg: "#ffebee", border: "#ef5350", fg: "#b71c1c" },
  transfer: { bg: "#e3f2fd", border: "#42a5f5", fg: "#0d47a1" },
};

function ariaLabel(loc: Location): string {
  const state = cellState(loc);
  if (state === "transfer") return `${loc.code}, transfer point`;
  if (state === "occupied") return `${loc.code}, occupied, pallet ${loc.pallet?.pallet_number}`;
  return `${loc.code}, free`;
}

function cellText(loc: Location): string {
  const state = cellState(loc);
  if (state === "transfer") return "Transfer point";
  if (state === "occupied") return loc.pallet?.pallet_number ?? "";
  return "Free";
}

interface Props {
  locations: Location[];
  onCellClick: (loc: Location) => void;
}

export default function WarehouseMap({ locations, onCellClick }: Props) {
  const byCode = new Map(locations.map((l) => [l.code, l]));

  return (
    <Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1.5rem repeat(5, minmax(0, 1fr))",
          gap: 0.75,
          maxWidth: 520,
          width: "100%",
        }}
      >
        {/* Header row: empty corner + column letters */}
        <Box />
        {COLUMNS.map((col) => (
          <Typography key={col} align="center" variant="subtitle2" aria-hidden>
            {col}
          </Typography>
        ))}

        {ROWS.map((row) => (
          <RowGroup key={row} row={row} byCode={byCode} onCellClick={onCellClick} />
        ))}
      </Box>

      <Legend />
    </Box>
  );
}

function RowGroup({
  row,
  byCode,
  onCellClick,
}: {
  row: number;
  byCode: Map<string, Location>;
  onCellClick: (loc: Location) => void;
}) {
  return (
    <>
      <Typography
        align="center"
        variant="subtitle2"
        sx={{ alignSelf: "center" }}
        aria-hidden
      >
        {row}
      </Typography>
      {COLUMNS.map((col) => {
        const loc = byCode.get(`${col}${row}`);
        if (!loc) return <Box key={`${col}${row}`} />;
        const style = STATE_STYLE[cellState(loc)];
        return (
          <Box
            key={loc.code}
            component="button"
            type="button"
            data-testid={`cell-${loc.code}`}
            data-state={cellState(loc)}
            aria-label={ariaLabel(loc)}
            onClick={() => onCellClick(loc)}
            sx={{
              minHeight: 56,
              p: 0.5,
              border: `2px solid ${style.border}`,
              borderRadius: 1,
              backgroundColor: style.bg,
              color: style.fg,
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.25,
              font: "inherit",
              "&:hover": { filter: "brightness(0.97)" },
              "&:focus-visible": { outline: "2px solid #1565c0", outlineOffset: 1 },
            }}
          >
            <Box component="span" sx={{ fontWeight: 700, fontSize: "0.8rem" }}>
              {loc.code}
            </Box>
            <Box
              component="span"
              sx={{ fontSize: "0.68rem", lineHeight: 1.1, textAlign: "center", wordBreak: "break-word" }}
            >
              {cellText(loc)}
            </Box>
          </Box>
        );
      })}
    </>
  );
}

function Legend() {
  const items: { state: CellState; label: string }[] = [
    { state: "free", label: "Free" },
    { state: "occupied", label: "Occupied" },
    { state: "transfer", label: "Transfer point" },
  ];
  return (
    <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: "wrap" }}>
      {items.map(({ state, label }) => (
        <Stack key={state} direction="row" spacing={0.75} alignItems="center">
          <Box
            sx={{
              width: 16,
              height: 16,
              borderRadius: 0.5,
              backgroundColor: STATE_STYLE[state].bg,
              border: `2px solid ${STATE_STYLE[state].border}`,
            }}
          />
          <Typography variant="body2">{label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
