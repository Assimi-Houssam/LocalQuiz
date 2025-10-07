import { useState, useEffect } from "react";
import "./App.css";
import Navbar from "./layout/Layouts";
import Thequiz from "./pages/Thequiz";
import CreateSession from "./pages/Createsession";
import Getsession from "./pages/Getsession";
import Login from "./components/Login";
import toast, { Toaster } from "react-hot-toast";
import BarTitle from "./components/BarTitle";

function App() {
  const [page, setPage] = useState("create");
  const [needlogin, setNeedlogin] = useState(false);
  const [pageKey, setPageKey] = useState(0); // counter to force remount
  // const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [log_in_out, setLog_in_out] = useState(false);


  useEffect(() => {
    if (window.api?.isloggedin) {
      window.api.isloggedin().then((response) => {
        if (response.logged_in) {
          setLog_in_out(true);
        }
      });
    }
  }, []);

  const handleCreateSession = () => {
    setPage("create");
    setPageKey((k) => k + 1);
  };

  const handleDemoQuiz = () => {
    setPage("demo");
    setPageKey((k) => k + 1);
  };

  const handleGetSession = () => {
    setPage("get");
    setPageKey((k) => k + 1);
  };

  const handleChooseServer = (serverUrl: string) => {
    if (window.api?.server_info) {
      window.api.server_info(serverUrl).then((response) => {
        if (response.success) {
          toast.success("Le serveur a été mis à jour avec succès.");
        } else {
          toast.error(
            "Une erreur est survenue lors de la mise à jour du serveur."
          );
        }
      });
    }
  };

  const handleSyncNow = () => {
    if (window?.api?.isloggedin) {
      window.api.isloggedin().then((response) => {
        console.log("Login status for sync:", response);
        if (!response.logged_in) {
          toast.error("Vous devez être connecté pour synchroniser.");
          setNeedlogin(true);
          return;
        }
      });
    }
    if (window.api?.syncNow) {
      window.api.syncNow().then((response) => {
        if (response.success) {
          toast.success("Synchronisation réussie." + (response.message || ""));
        } else {
          toast.error(
            response.message || "Échec de la synchronisation."
          );
        }
      });
    }
  };

  useEffect(() => {
    if (!window?.api?.onAuthRequired) return;
    const unsubscribe = window.api.onAuthRequired((payload) => {
      toast.error(payload?.reason || "Session expired, please login again.");
      setLog_in_out(false);
      setNeedlogin(true);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async (email: string, password: string) => {
    try {
      if (window.api?.login) {
        const response = await window.api.login(email, password);
        if (response.success) {
          setNeedlogin(false);
          setLog_in_out(true);
          toast.success("Login successful!");
        } else {
          toast.error(response.message || "Login failed. Please try again.");
          setNeedlogin(false);
          return;
        }
      }
      setNeedlogin(false);
    } catch (error) {
      console.error("Login failed:", error);
      toast.error("Login failed due to an unexpected error.");
    }
  };

  const handleLoginCancel = () => {
    setNeedlogin(false);
  };

  const handleLogout = () => {
    if (!log_in_out) {
      setNeedlogin(true);
      return;
    }
    if (window.api?.loggedout) {
      window.api.loggedout().then((response) => {
        if (response.success) {
          toast.success("Logged out successfully.");
          setLog_in_out(false);
          setNeedlogin(true);
        } else {
          toast.error("Logout failed.");
        }
      });
    }
  };

  return (
    <>
      <div className=" h-screen w-screen overflow-hidden bg-gradient-to-b from-gray-500/50 to-white">
        <BarTitle />
        <Navbar
          onCreateSession={handleCreateSession}
          onDemoQuiz={handleDemoQuiz}
          onGetSession={handleGetSession}
          onChooseServer={handleChooseServer}
          onSyncNow={handleSyncNow}
          onLogout={handleLogout}
          isLoggedIn={log_in_out}
        >
          {needlogin && (
            <Login onLogin={handleLogin} onCancel={handleLoginCancel} />
          )}
          {page === "create" && <CreateSession key={`create-${pageKey}`} />}
          {page === "demo" && <Thequiz key={`demo-${pageKey}`} />}
          {page === "get" && <Getsession key={`get-${pageKey}`} />}
        </Navbar>
        <Toaster position="bottom-right" reverseOrder={false} />
      </div>
    </>
  );
}

export default App;
