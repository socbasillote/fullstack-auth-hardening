import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:3000/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Logout failed");
      }

      navigate("/login", { replace: true });
    } catch (error) {
      setError(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="text-3xl font-bold">Dashboard</div>

      <p>Welcome to your dashboard!</p>

      <button
        onClick={handleLogout}
        disabled={loading}
        className="mt-4 px-4 py-2 bg-black text-white rounded-lg"
      >
        Logout
      </button>
    </div>
  );
}

export default Dashboard;
