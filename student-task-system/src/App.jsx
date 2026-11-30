
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { supabase } from "./supabase";

import Login from "./pages/login";
import Dashboard from "./pages/dashboard";

import "./App.css";

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    let authChanged = false;

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        if (!active) return;

        authChanged = true;
        setSession(currentSession);
        setAuthError("");
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authChanged) return;

      if (error) {
        setAuthError(error.message);
      } else {
        setSession(data.session);
      }

      setLoading(false);
    }).catch((error) => {
      if (!active || authChanged) return;

      setAuthError(error.message);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <LoaderCircle size={35} className="spinner" />
        <p>Loading your workspace...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="loading-screen">
        <p>{authError}</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return session
    ? <Dashboard key={session.user.id} user={session.user} />
    : <Login />;
}

export default App;
