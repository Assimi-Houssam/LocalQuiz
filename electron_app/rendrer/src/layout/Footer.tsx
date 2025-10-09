import { useState } from "react";
import About from "../components/About";

export function Footer() {
    const [aboutpopup , setAboutpopup] = useState(false);

const handleCancel = () => {
    setAboutpopup(false);
}
    
  return (
    <footer className="absolute bottom-0 right-0 text-sm text-gray-500 z-20 ">
      <div className="p-1  underline decoration-gray-500 cursor-default hover:text-gray-700 hover:decoration-gray-700"
      onClick={() => {setAboutpopup(true)}}>
        <p className=" font-thin">
          © 2025 Sonasid | About 
        </p>
      </div>
        {aboutpopup && <About cancel={handleCancel} />}
    </footer>
  );
}