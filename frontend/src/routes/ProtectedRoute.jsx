import { Navigate } from "react-router";
import useAuth from "../hooks/useAuth";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  // Wait while authentication is being restored
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f1f6f4]">
        <p className="font-medium text-[#0b766e]">Checking your session...</p>
      </div>
    );
  }

  // Redirect unauthenticated users
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Prevent unauthorized role access
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Allow access
  return children;
}
