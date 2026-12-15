import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

export function ProtectedRoute({ roles, login }: { roles: Role[]; login: string }) {
  const { user } = useAuth();
  if (!user) return <Navigate to={login} replace />;
  if (!roles.includes(user.role)) return <Navigate to={login} replace />;
  return <Outlet />;
}
