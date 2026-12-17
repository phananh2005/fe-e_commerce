import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getHomePathForRoles, useAuth } from "../context/AuthContext";
import { LoadingScreen } from "./LoadingScreen";

export function RoleRoute({ allowedRoles }: { allowedRoles: string[] }) {
  const { status, session } = useAuth();
  const location = useLocation();

  if (status === "checking") return <LoadingScreen label="Đang kiểm tra quyền truy cập..." />;
  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  const roles = session?.user.roles ?? [];
  if (!allowedRoles.some((role) => roles.includes(role))) {
    return <Navigate to={getHomePathForRoles(roles)} replace />;
  }
  return <Outlet />;
}
