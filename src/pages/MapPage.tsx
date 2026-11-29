import AddIcon from "@mui/icons-material/Add";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { useAuth } from "../auth/AuthContext";
import LoadDialog from "../components/LoadDialog";
import PalletDetailsDialog from "../components/PalletDetailsDialog";
import WarehouseMap from "../components/WarehouseMap";
import { freeStorageLocations, useLocations } from "../hooks/useWarehouse";
import type { Location } from "../types";

export default function MapPage() {
  const { user } = useAuth();
  const canOperate = user?.role === "TECHNICIAN" || user?.role === "ADMIN";
  const { data: locations, isLoading, isError } = useLocations();

  const [detailsLocation, setDetailsLocation] = useState<Location | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [preselected, setPreselected] = useState<string | undefined>(undefined);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const handleCellClick = (loc: Location) => {
    if (loc.is_transfer_point) return; // A1 is not selectable
    if (loc.is_occupied) {
      setDetailsLocation(loc);
    } else if (canOperate) {
      setPreselected(loc.code);
      setLoadOpen(true);
    }
  };

  const openGlobalLoad = () => {
    setPreselected(undefined);
    setLoadOpen(true);
  };

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (isError || !locations) {
    return <Alert severity="error">Could not load the warehouse map.</Alert>;
  }

  return (
    <Box>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="h4">Warehouse map</Typography>
        {canOperate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openGlobalLoad}
            data-testid="global-load-button"
          >
            Load pallet
          </Button>
        )}
      </Stack>

      <WarehouseMap locations={locations} onCellClick={handleCellClick} />

      <PalletDetailsDialog
        location={detailsLocation}
        canOperate={canOperate}
        onClose={() => setDetailsLocation(null)}
        onUnloaded={(msg) => setSnackbar(msg)}
      />

      <LoadDialog
        open={loadOpen}
        onClose={() => setLoadOpen(false)}
        freeLocations={freeStorageLocations(locations)}
        preselectedCode={preselected}
        onSuccess={(msg) => setSnackbar(msg)}
      />

      <Snackbar
        open={!!snackbar}
        autoHideDuration={4000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="success"
          onClose={() => setSnackbar(null)}
          data-testid="success-snackbar"
        >
          {snackbar}
        </Alert>
      </Snackbar>
    </Box>
  );
}
