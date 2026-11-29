import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError, api } from "../api/client";
import type { Role, User } from "../types";

const USERS_KEY = ["users"] as const;

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { data: users, isLoading, isError } = useQuery({
    queryKey: USERS_KEY,
    queryFn: api.users,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [toggleTarget, setToggleTarget] = useState<User | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: USERS_KEY });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) => api.updateUser(id, { role }),
    onSuccess: () => {
      invalidate();
      setSnackbar("Role updated.");
    },
    onError: (e) => setSnackbar(e instanceof ApiError ? e.message : "Update failed."),
  });

  const toggleMutation = useMutation({
    mutationFn: (user: User) => api.updateUser(user.id, { is_active: !user.is_active }),
    onSuccess: (updated) => {
      invalidate();
      setSnackbar(`${updated.username} ${updated.is_active ? "reactivated" : "deactivated"}.`);
      setToggleTarget(null);
    },
    onError: (e) => {
      setSnackbar(e instanceof ApiError ? e.message : "Update failed.");
      setToggleTarget(null);
    },
  });

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }
  if (isError || !users) {
    return <Alert severity="error">Could not load users.</Alert>;
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h4">Users</Typography>
        <Button variant="contained" onClick={() => setCreateOpen(true)} data-testid="create-user-button">
          Create user
        </Button>
      </Stack>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Username</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => {
              const isAdmin = u.role === "ADMIN";
              return (
                <TableRow key={u.id} data-testid={`user-row-${u.username}`}>
                  <TableCell>{u.username}</TableCell>
                  <TableCell>
                    {isAdmin ? (
                      <Chip label="ADMIN" color="error" size="small" />
                    ) : (
                      <TextField
                        select
                        size="small"
                        value={u.role}
                        onChange={(e) =>
                          roleMutation.mutate({ id: u.id, role: e.target.value as Role })
                        }
                        SelectProps={{
                          native: true,
                          inputProps: { "data-testid": `role-select-${u.username}` },
                        }}
                      >
                        <option value="AUDITOR">AUDITOR</option>
                        <option value="TECHNICIAN">TECHNICIAN</option>
                      </TextField>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={u.is_active ? "Active" : "Inactive"}
                      color={u.is_active ? "success" : "default"}
                      size="small"
                      data-testid={`active-status-${u.username}`}
                    />
                  </TableCell>
                  <TableCell align="right">
                    {isAdmin ? (
                      <Typography variant="body2" color="text.secondary">
                        Read-only
                      </Typography>
                    ) : (
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          onClick={() => setResetTarget(u)}
                          data-testid={`reset-password-${u.username}`}
                        >
                          Reset password
                        </Button>
                        <Button
                          size="small"
                          color={u.is_active ? "error" : "success"}
                          onClick={() => setToggleTarget(u)}
                          data-testid={`toggle-active-${u.username}`}
                        >
                          {u.is_active ? "Deactivate" : "Reactivate"}
                        </Button>
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(name) => {
          invalidate();
          setSnackbar(`Created ${name}.`);
        }}
      />

      <ResetPasswordDialog
        target={resetTarget}
        onClose={() => setResetTarget(null)}
        onDone={(name) => setSnackbar(`Password reset for ${name}.`)}
      />

      <Dialog open={!!toggleTarget} onClose={() => setToggleTarget(null)}>
        <DialogTitle>{toggleTarget?.is_active ? "Deactivate" : "Reactivate"} user</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {toggleTarget?.is_active ? "Deactivate" : "Reactivate"} {toggleTarget?.username}?
            {toggleTarget?.is_active && " Their access tokens will be revoked."}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToggleTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            color={toggleTarget?.is_active ? "error" : "success"}
            disabled={toggleMutation.isPending}
            onClick={() => toggleTarget && toggleMutation.mutate(toggleTarget)}
            data-testid="confirm-toggle-active"
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snackbar}
        autoHideDuration={4000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="success" onClose={() => setSnackbar(null)} data-testid="users-snackbar">
          {snackbar}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function CreateUserDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (name: string) => void;
}) {
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<Role>("TECHNICIAN");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const reset = () => {
    setUsername("");
    setRole("TECHNICIAN");
    setPassword("");
    setErrors({});
    setFormError(null);
  };

  const mutation = useMutation({
    mutationFn: () => api.createUser({ username: username.trim(), role, password }),
    onSuccess: (user) => {
      onCreated(user.username);
      reset();
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "validation_error" && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors)) mapped[k] = msgs.join(" ");
        setErrors(mapped);
      } else {
        setFormError(err instanceof ApiError ? err.message : "Could not create user.");
      }
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    const clientErrors: Record<string, string> = {};
    if (!username.trim()) clientErrors.username = "Required.";
    if (password.length < 12) clientErrors.password = "At least 12 characters.";
    else if (/\s/.test(password)) clientErrors.password = "No whitespace.";
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    mutation.mutate();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={onSubmit}>
        <DialogTitle>Create user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError && <Alert severity="error" data-testid="create-error">{formError}</Alert>}
            <TextField
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={!!errors.username}
              helperText={errors.username}
              inputProps={{ "data-testid": "new-username" }}
              autoFocus
            />
            <TextField
              select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              SelectProps={{ native: true, inputProps: { "data-testid": "new-role" } }}
              InputLabelProps={{ shrink: true }}
            >
              <option value="TECHNICIAN">TECHNICIAN</option>
              <option value="AUDITOR">AUDITOR</option>
            </TextField>
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={!!errors.password}
              helperText={errors.password || "Minimum 12 characters, no whitespace."}
              inputProps={{ "data-testid": "new-password" }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending} data-testid="create-submit">
            Create
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function ResetPasswordDialog({
  target,
  onClose,
  onDone,
}: {
  target: User | null;
  onClose: () => void;
  onDone: (name: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => api.setPassword(target!.id, password),
    onSuccess: () => {
      onDone(target!.username);
      setPassword("");
      setError(null);
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.errors?.password) {
        setError(err.errors.password.join(" "));
      } else {
        setError(err instanceof ApiError ? err.message : "Could not reset password.");
      }
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 12) {
      setError("At least 12 characters.");
      return;
    }
    if (/\s/.test(password)) {
      setError("No whitespace.");
      return;
    }
    mutation.mutate();
  };

  return (
    <Dialog open={!!target} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={onSubmit}>
        <DialogTitle>Reset password — {target?.username}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error" data-testid="reset-error">{error}</Alert>}
            <TextField
              label="New password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              inputProps={{ "data-testid": "reset-password-input" }}
              autoFocus
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending} data-testid="reset-password-submit">
            Set password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
