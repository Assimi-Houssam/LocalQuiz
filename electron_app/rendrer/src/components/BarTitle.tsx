import logo from "../assets/logo.png";
import { X, Maximize2, Minimize2, Minus } from "lucide-react";
import { useState, type CSSProperties } from "react";

export default function BarTitle() {
  const [isMaximized, setIsMaximized] = useState(false);

  const handleMinimize = () => {
    if (window.api?.minimizeApp) {
      window.api.minimizeApp();
    }
  };
  const handlleclose = () => {
    if (window.api?.closeApp) {
      window.api.closeApp();
    }
  };

  const handlmaximize = () => {
    if (window.api?.maximizeApp) {
      window.api.maximizeApp();
      setIsMaximized(!isMaximized);
    }
  };

  return (
    <div
      className="flex w-screen h-7 border-1 border-orange-400 bg-gradient-to-r from-orange-400 via-orange-400/90 to-orange-400/80"
      style={{ WebkitAppRegion: "drag" } as CSSProperties}
    >
      <img src={logo} alt="bar" className="h-auto w-auto" />
      <div className=" w-screen text-center font-serif italic tracking-widest text-lg select-none">
        Sonasid LSGR
      </div>

      <div
        className="absolute right-2 -top-[1px]"
        style={{ WebkitAppRegion: "no-drag" } as CSSProperties}
      >
        <button
          className="p-1 rounded-md group hover:bg-white/80 h-7"
          onClick={handleMinimize}
        >
          <Minus className="text-black/35  h-4 w-4" />
        </button>
        <button
          className="ml-4 p-1 rounded-md group hover:bg-white/80 h-7 "
          onClick={handlmaximize}
        >
          {isMaximized ? (
            <Minimize2 className="text-black/35  h-5 w-5" />
          ) : (
            <Maximize2 className="text-black/35  h-5 w-5" />
          )}
        </button>
        <button
          className="ml-4 p-1 rounded-md group hover:bg-red-600/80 h-7 "
          onClick={handlleclose}
        >
          <X className="text-black/35 h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
