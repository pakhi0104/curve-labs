import { useEffect, useState } from "react";

const NAME = "CURVE LABS";
const SYMBOLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ΩµβλΔ#<>";
const randomChar = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

export default function Splash() {
  const [text, setText] = useState(NAME);
  const [stage, setStage] = useState("show"); // show -> fade -> gone

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = Date.now();
    const timer = setInterval(() => {
      const done = still ? NAME.length : Math.floor((Date.now() - start - 500) / 130); // letters settle left to right
      setText([...NAME].map((ch, i) => (ch === " " || i < done ? ch : randomChar())).join(""));
      if (done >= NAME.length) clearInterval(timer);
    }, 60);
    const fade = setTimeout(() => setStage("fade"), 2600);
    const gone = setTimeout(() => setStage("gone"), 3200);
    return () => { clearInterval(timer); clearTimeout(fade); clearTimeout(gone); };
  }, []);

  if (stage === "gone") return null;
  return (
    <div className={`splash ${stage}`} onClick={() => setStage("gone")}>
      <div>
        <img src="/logo.svg" alt="" />
        <h1 aria-label={NAME}>{text}</h1>
        <svg viewBox="0 0 300 40" aria-hidden="true">
          <path d="M0 35 H120 C170 35 185 30 200 5" pathLength="1" />
        </svg>
      </div>
    </div>
  );
}