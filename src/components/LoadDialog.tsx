import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from "@mui/material";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { ApiError, api } from "../api/client";
import type { LoadBody } from "../api/client";
import { LOCATIONS_KEY } from "../hooks/useWarehouse";
import type { Location } from "../types";

const PALLET_RE = /^[A-Za-z0-9-]{1,32}$/;
const BARCODE_RE = /^[A-Za-z0-9-]{4,64}$/;

interface Props {
  open: boolean;
  onClose: () => void;
  freeLocations: Location[];
  preselectedCode?: string;
  onSuccess: (message: string) => void;
}

type Fields = Record<"pallet_number" | "barcode" | "item_name" | "quantity" | "location_code", string>;

const EMPTY: Fields = {
  pallet_number: "",
  barcode: "",
  item_name: "",
  quantity: "",
  location_code: "",
};

function clientValidate(f: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {};
  if (!PALLET_RE.test(f.pallet_number.trim()))
    e.pallet_number = "1–32 letters, digits or hyphens.";
  if (!BARCODE_RE.test(f.barcode.trim()))
    e.barcode = "4–64 letters, digits or hyphens.";
  const name = f.item_name.trim();
  if (name.length < 1 || name.length > 120) e.item_name = "1–120 characters.";
  const qty = Number(f.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 100000)
    e.quantity = "Whole number between 1 and 100000.";
  if (!f.location_code) e.location_code = "Choose a destination.";
  return e;
}

export default function LoadDialog({
  open,
  onClose,
  freeLocations,
  preselectedCode,
  onSuccess,
}: Props) {
  const queryClient = useQueryClient();
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Reset form each time the dialog opens, honouring the preselected cell.
  useEffect(() => {
    if (open) {
      setFields({ ...EMPTY, location_code: preselectedCode ?? "" });
      setErrors({});
      setFormError(null);
    }
  }, [open, preselectedCode]);

  const mutation = useMutation({
    mutationFn: (body: LoadBody) => api.load(body),
    onSuccess: (pallet) => {
      queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
      onSuccess(`Loaded ${pallet.pallet_number} into ${pallet.location_code}.`);
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === "validation_error" && err.errors) {
          const mapped: Partial<Record<keyof Fields, string>> = {};
          for (const [k, msgs] of Object.entries(err.errors)) {
            mapped[k as keyof Fields] = msgs.join(" ");
          }
          setErrors(mapped);
          return;
        }
        // 409 conflicts and other business errors: show message, refresh map,
        // keep the dialog open so the user can adjust.
        setFormError(err.message);
        queryClient.invalidateQueries({ queryKey: LOCATIONS_KEY });
        return;
      }
      setFormError("Something went wrong. Please try again.");
    },
  });

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const clientErrors = clientValidate(fields);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;
    mutation.mutate({
      pallet_number: fields.pallet_number.trim(),
      barcode: fields.barcode.trim(),
      item_name: fields.item_name.trim(),
      quantity: Number(fields.quantity),
      location_code: fields.location_code,
    });
  };

  // The preselected cell may not be in the free list if it just got taken; keep
  // it as an option so the control still shows the user's choice.
  const options = [...freeLocations];
  if (
    preselectedCode &&
    !options.some((l) => l.code === preselectedCode) &&
    fields.location_code === preselectedCode
  ) {
    options.unshift({ code: preselectedCode } as Location);
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={onSubmit}>
        <DialogTitle>Load pallet</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError && (
              <Alert severity="error" data-testid="load-error">
                {formError}
              </Alert>
            )}
            <TextField
              label="Pallet number"
              value={fields.pallet_number}
              onChange={set("pallet_number")}
              error={!!errors.pallet_number}
              helperText={errors.pallet_number}
              inputProps={{ "data-testid": "load-pallet-number" }}
              autoFocus
            />
            <TextField
              label="Barcode"
              value={fields.barcode}
              onChange={set("barcode")}
              error={!!errors.barcode}
              helperText={errors.barcode}
              inputProps={{ "data-testid": "load-barcode" }}
            />
            <TextField
              label="Item name"
              value={fields.item_name}
              onChange={set("item_name")}
              error={!!errors.item_name}
              helperText={errors.item_name}
              inputProps={{ "data-testid": "load-item-name" }}
            />
            <TextField
              label="Quantity"
              type="number"
              value={fields.quantity}
              onChange={set("quantity")}
              error={!!errors.quantity}
              helperText={errors.quantity}
              inputProps={{ "data-testid": "load-quantity", min: 1, max: 100000 }}
            />
            <TextField
              select
              label="Destination"
              value={fields.location_code}
              onChange={set("location_code")}
              error={!!errors.location_code}
              helperText={errors.location_code}
              SelectProps={{ native: true, inputProps: { "data-testid": "load-destination" } }}
              InputLabelProps={{ shrink: true }}
            >
              <option value="" disabled>
                Select a free location
              </option>
              {options.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code}
                </option>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} data-testid="load-cancel">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={mutation.isPending}
            data-testid="load-submit"
          >
            {mutation.isPending ? "Loading…" : "Load"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
