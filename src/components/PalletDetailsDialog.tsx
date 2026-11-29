import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError, api } from "../api/client";
import { LOCATIONS_KEY } from "../hooks/useWarehouse";
import type { Location } from "../types";

function Field({ label, value, testid }: { label: string; value: string; testid?: string }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography color="text.secondary">{label}</Typography>
      <Typography sx={{ fontWeight: 600, textAlign: "right" }} data-testid={testid}>
        {value}
      </Typography>
    </Stack>
  );
}

interface Props {
  location: Location | null;
  canOperate: boolean;
  onClose: () => void;
  onUnloaded: (message: string) => void;
}

export default function PalletDetailsDialog({
  location,
  canOperate,
  onClose,
  onUnloaded,
}: Props) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unload = useMutation({
    mutationFn: (code: string) => api.unload(code),
    onSuccess: (pallet) => {
      queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
      onUnloaded(`Unloaded ${pallet.pallet_number} from ${pallet.location_code}.`);
      setConfirming(false);
      onClose();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Unable to unload.");
      queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
    },
  });

  const open = location !== null && location.pallet !== null;
  const pallet = location?.pallet;

  const handleClose = () => {
    setConfirming(false);
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Location {location?.code}</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} data-testid="unload-error">
            {error}
          </Alert>
        )}
        {pallet && (
          <Stack spacing={1} data-testid="pallet-details">
            <Field label="Pallet number" value={pallet.pallet_number} testid="detail-pallet-number" />
            <Field label="Barcode" value={pallet.barcode} />
            <Field label="Item" value={pallet.item_name} />
            <Field label="Quantity" value={String(pallet.quantity)} />
            <Field label="Loaded at" value={new Date(pallet.loaded_at).toLocaleString()} />
            <Field label="Loaded by" value={pallet.loaded_by ?? "—"} />
          </Stack>
        )}
        {confirming && (
          <DialogContentText sx={{ mt: 2 }} data-testid="unload-confirm-text">
            Unload pallet {pallet?.pallet_number} from {location?.code}?
          </DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Close</Button>
        {canOperate && !confirming && (
          <Button
            color="error"
            variant="outlined"
            onClick={() => setConfirming(true)}
            data-testid="unload-button"
          >
            Unload
          </Button>
        )}
        {canOperate && confirming && (
          <Button
            color="error"
            variant="contained"
            disabled={unload.isPending}
            onClick={() => location && unload.mutate(location.code)}
            data-testid="confirm-unload-button"
          >
            {unload.isPending ? "Unloading…" : "Confirm unload"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
