import { useEffect, useState } from "react";
import "./splash.css";

export default function Splash() {
  const [stage, setStage] = useState("show"); // show -> fade -> gone

  useEffect(() => {
    const fade = setTimeout(() => setStage("fade"), 2700);
    const gone = setTimeout(() => setStage("gone"), 3200);
    return () => { clearTimeout(fade); clearTimeout(gone); };
  }, []);

  if (stage === "gone") return null;

  return (
    <div className={`scope ${stage}`} onClick={() => setStage("gone")}>
      <div className="scope-box">
        <svg viewBox="0 0 600 320" aria-hidden="true">
          <path className="scope-axis" d="M40 20V290H560" />
          <path className="scope-trace" pathLength="1" d="M40 286H260C350 286 390 260 425 30" />
        </svg>
        <h1 className="scope-name">CURVE LABS</h1>
      </div>
    </div>
  );
}
