import { Navigate, Route, Routes } from "react-router-dom";

import { RequireAuth, RequireRole } from "./auth/guards";
import Layout from "./components/Layout";
import ForbiddenPage from "./pages/ForbiddenPage";
import LoginPage from "./pages/LoginPage";
import MapPage from "./pages/MapPage";
import { DashboardPage, ShuttlePage, UsersPage } from "./pages/placeholders";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<MapPage />} />
          <Route path="/shuttle" element={<ShuttlePage />} />
          <Route path="/403" element={<ForbiddenPage />} />

          <Route element={<RequireRole roles={["AUDITOR", "ADMIN"]} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route element={<RequireRole roles={["ADMIN"]} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
