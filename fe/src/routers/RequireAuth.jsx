import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredAuthUser } from "@/utils/auth";

export function RequireAuth() {
    const location = useLocation();
    const user = getStoredAuthUser();
    return user?.token ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export function RequireAdmin() {
    const user = getStoredAuthUser();
    return user?.type === "admin" ? <Outlet /> : <Navigate to="/" replace />;
}
