import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute() {
  const [isAuthentecated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch("http://localhost:3000/api/auth/me", {
          method: "GET",
          credentials: "include",
        });

        setIsAuthenticated(response.ok);
      } catch (error) {
        console.log(error);
        setIsAuthenticated(false);
      }
    }

    checkAuth();
  }, []);

  // Wait until authentication is checked
  if (isAuthentecated === null) {
    return <div>Checking authentication...</div>;
  }

  // Redirect unauthenticated users
  if (!isAuthentecated) {
    return <Navigate to="/" replace />;
  }

  // Allow authenticated users
  return <Outlet />;
}

export default ProtectedRoute;
