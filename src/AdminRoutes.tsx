import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./admin/AuthContext";
import AdminLogin from "./admin/AdminLogin";
import AdminPanel from "./admin/AdminPanel";
import ProtectedRoute from "./admin/ProtectedRoute";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&family=Inter:wght@400;500;600&display=swap";

// Fraunces ve Inter'i yalnızca admin kullanıyor; müşteri menüsü kendi fontlarını taşır
if (!document.querySelector(`link[href="${FONTS}"]`)) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = FONTS;
  document.head.append(link);
}

/** Admin ayrı bir pakettir: müşteri telefonuna hiç indirilmez. */
export default function AdminRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route index element={<AdminLogin />} />
        <Route
          path="panel"
          element={
            <ProtectedRoute>
              <AdminPanel />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}
