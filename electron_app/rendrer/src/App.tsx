import { useState,  } from "react";
import "./App.css";
import Navbar from "./layout/Layouts";
import Thequiz from "./pages/Thequiz";
import CreateSession from "./pages/Createsession";
import Getsession from "./pages/Getsession";
import  { Toaster } from "react-hot-toast";
import BarTitle from "./components/BarTitle";

function App() {
  const [page, setPage] = useState("create");
  const [pageKey, setPageKey] = useState(0); // counter to force remount
  // const [showDebugPanel, setShowDebugPanel] = useState(false);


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
  
  return (
    <>
      <div className=" h-screen w-screen overflow-hidden bg-gradient-to-b from-gray-500/50 to-white">
        <BarTitle />
        <Navbar
          onCreateSession={handleCreateSession}
          onDemoQuiz={handleDemoQuiz}
          onGetSession={handleGetSession}
        >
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
