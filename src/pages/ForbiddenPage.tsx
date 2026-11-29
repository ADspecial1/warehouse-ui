import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <Box sx={{ textAlign: "center", mt: 6 }} data-testid="forbidden-page">
      <Typography variant="h3" gutterBottom>
        403
      </Typography>
      <Typography color="text.secondary" gutterBottom>
        You don&apos;t have access to that page.
      </Typography>
      <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate("/")}>
        Back to map
      </Button>
    </Box>
  );
}
