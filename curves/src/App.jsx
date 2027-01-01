import { useEffect, useRef, useState } from "react";
import { Simulation } from "eecircuit-engine";
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer } from "recharts";
import { devices, toPoints } from "./devices";
import { formulas } from "./formulas";
import { solve } from "./solve";
import Splash from "./splash";
import "./App.css";
import "./responsive.css";

const sim = new Simulation();
const ready = sim.start();
const COLORS = ["var(--line1)", "var(--line2)", "var(--line3)"];
const NAMES = { "v(a)": "A", "v(b)": "B", "v(out)": "Output" };
const short = v => +v.toPrecision(3);

const groups = {
  "Basic": /^(Resistor|Capacitor|Inductor)/,
  "Diodes": /(Diode|diode|Zener)/,
  "Optoelectronic": /^(LED|Photo|Solar|Opto)/,
  "Transistors": /(BJT|MOS|JFET|IGBT)/,
  "CMOS gates": /^CMOS/,
  "Thyristors and UJT": /^(SCR|TRIAC|DIAC|UJT)/,
};
const groupOf = n => /^(LED|Photo|Solar|Opto)/.test(n) ? "Optoelectronic"
  : /^CMOS/.test(n) ? "CMOS gates"
  : Object.keys(groups).find(g => groups[g].test(n));

function Calculator({ calc: [label, inputs, fn, unit] }) {
  const names = [...Object.keys(inputs), unit ? `${label} (${unit})` : label];
  const usual = [...Object.values(inputs), fn(...Object.values(inputs))];
  const [values, setValues] = useState(names.map(() => ""));

  const nums = values.map(v => (v.trim() === "" ? NaN : Number(v)));
  const empty = nums.filter(Number.isNaN).length;
  const i = nums.findIndex(Number.isNaN);
  const answer = empty === 1 ? solve(fn, nums, usual[i]) : NaN;

  return (
    <section className="card">
      <h3>Calculator</h3>
      <p>Fill all boxes except the one you want to find.</p>
      {names.map((name, k) => (
        <label key={name}>{name}
          <input type="number" step="any" value={values[k]} placeholder={`e.g. ${short(usual[k])}`}
            onChange={ev => setValues(values.map((v, j) => (j === k ? ev.target.value : v)))} />
        </label>
      ))}
      <p className="result">
        {empty !== 1 ? (empty ? `Fill ${empty - 1} more.` : "Clear the box you want to find.")
          : Number.isFinite(answer) ? <>{names[i]}: <b>{short(answer)}</b></>
          : "No valid answer for these values."}
      </p>
    </section>
  );
}

const blank = () => [["", ""], ["", ""], ["", ""]];

const toMine = rows => rows
  .filter(([x, y]) => x.trim() !== "" && y.trim() !== "")
  .map(([x, y]) => ({ x: Number(x), mine: Number(y) }))
  .filter(p => Number.isFinite(p.x) && Number.isFinite(p.mine))
  .sort((a, b) => a.x - b.x);

// a random id per browser, so visitors don't overwrite each other's readings
const visitorId = () => {
  try {
    let v = localStorage.getItem("visitor");
    if (!v) localStorage.setItem("visitor", (v = Math.random().toString(36).slice(2)));
    return v;
  } catch { return "guest"; }
};

export default function App() {
  const [readings, setReadings] = useState({}); // kept separately for each device and curve
  const [hideModel, setHideModel] = useState(false);
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("theme") || "dark"; } catch { return "dark"; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch { /* storage blocked */ }
  }, [theme]);
  const [device, setDevice] = useState("Diode");
  const [type, setType] = useState("Forward");
  const [data, setData] = useState([]);
  const [status, setStatus] = useState("");
  const queue = useRef(ready); // one simulation at a time

  const curve = devices[device][type];

  useEffect(() => {
    let cancelled = false;
    setData([]);
    setStatus("Simulating...");
    queue.current = queue.current.then(async () => {
      if (cancelled) return;
      try {
        sim.setNetList(curve.net);
        const result = await sim.runSim();
        if (!cancelled) { setData(toPoints(result, curve)); setStatus(""); }
      } catch (e) {
        if (!cancelled) setStatus("Simulation failed: " + e.message);
      }
    });
    return () => { cancelled = true; };
  }, [curve]);

  const pick = name => { setDevice(name); setType(Object.keys(devices[name])[0]); };

  const info = formulas[device];
  const id = `${device}/${type}`;
  const rows = readings[id] || blank();
  const setRows = next => setReadings({ ...readings, [id]: next });
  const mine = toMine(rows);
  const showMine = mine.length >= 3;

  useEffect(() => setNote(""), [device, type]);

  const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/readings`;
  async function save() {
    try {
      const res = await fetch(API, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: `${visitorId()}/${id}`, rows })
      });
      setNote(res.ok ? "Saved." : "Could not save.");
    } catch { setNote("Server is not running."); }
  }
  async function loadSaved() {
    try {
      const res = await fetch(`${API}?id=${encodeURIComponent(`${visitorId()}/${id}`)}`);
      if (!res.ok) return setNote("Nothing saved for this curve.");
      const saved = await res.json();
      setReadings(all => ({ ...all, [id]: saved }));
      setNote("Loaded.");
    } catch { setNote("Server is not running."); }
  }
  const edit = (r, c, v) => setRows(rows.map((row, i) => (i === r ? row.map((old, j) => (j === c ? v : old)) : row)));
  const shown = Object.keys(devices).filter(n => n.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="layout">
      <Splash />
      <aside>
        <h1 className="brand"><img src="/logo.svg" alt="" />Curve Labs</h1>
        <button className="toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {theme === "dark" ? "☀ Light mode" : "☾ Dark mode"}
        </button>
        <input className="search" placeholder="Search device" value={search} onChange={ev => setSearch(ev.target.value)} />
        {Object.keys(groups).map(g => {
          const list = shown.filter(n => groupOf(n) === g);
          return list.length > 0 && (
            <nav key={g}>
              <h4>{g}</h4>
              {list.map(n => <button key={n} className={n === device ? "active" : ""} onClick={() => pick(n)}>{n}</button>)}
            </nav>
          );
        })}
      </aside>

      <main>
        <h2>{device}</h2>
        <div className="tabs">
          {Object.keys(devices[device]).map(t => (
            <button key={t} className={t === type ? "active" : ""} onClick={() => setType(t)}>{t}</button>
          ))}
        </div>

        <section className="card">
          <p>{status || `X: ${curve.xl} | Y: ${curve.yl}`}</p>
           <div className="chartbox">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ bottom: 10, left: 10 }}>
              <CartesianGrid stroke="var(--border)" />
              <XAxis dataKey="x" type="number" stroke="var(--muted)" domain={["dataMin", "dataMax"]} tickFormatter={short} />
              <YAxis width={70} stroke="var(--muted)" tickFormatter={short} />
              <Tooltip formatter={short} labelFormatter={short} contentStyle={{ background: "var(--bg)", border: "1px solid var(--accent)" }} />
              <Legend />
              {!(showMine && hideModel) && curve.y.map((key, i) => (
                <Line key={key} dataKey={key} name={curve.y.length > 1 ? NAMES[key] : curve.yl}
                  stroke={COLORS[i]} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              ))}
              {showMine && (
                <Line data={mine} dataKey="mine" name="My readings" type="monotone" stroke="var(--mine)"
                  strokeWidth={2} dot={{ r: 5 }} isAnimationActive={false} />
              )}
            </LineChart>
          </ResponsiveContainer>
          </div>   
        </section>

        <section className="card readings">
          <h3>My readings</h3>
          <p>Enter at least 3 points, in the same units as the graph. X: {curve.xl} | Y: {curve.yl}</p>
          {rows.map((row, r) => (
            <div className="row" key={r}>
              {["X", "Y"].map((axis, c) => (
                <input key={axis} type="number" step="any" placeholder={axis} aria-label={`${axis} of point ${r + 1}`}
                  value={row[c]} onChange={ev => edit(r, c, ev.target.value)} />
              ))}
            </div>
          ))}
          <button className="plain" onClick={() => setRows([...rows, ["", ""]])}>+ Add point</button>
          <button className="plain" onClick={() => setRows(blank())}>Clear</button>
          <button className="plain" onClick={save}>Save</button>
          <button className="plain" onClick={loadSaved}>Load saved</button>
          {showMine && (
            <button className="plain" onClick={() => setHideModel(!hideModel)}>
              {hideModel ? "Show textbook curve" : "Hide textbook curve"}
            </button>
          )}
          <p role="status">{note}</p>
        </section>

        <div className="columns">
          <section className="card">
            <h3>Formulas</h3>
            {info.f.map(line => <p key={line} className="formula">{line}</p>)}
          </section>
          <Calculator key={device} calc={info.calc} />
        </div>
      </main>
    </div>
  );
}