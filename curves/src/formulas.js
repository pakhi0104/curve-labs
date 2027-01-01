// f = formulas shown, calc = [result label, {input: default}, function, unit]
const e = Math.exp;
const bjt = { f: ["β = Ic / Ib (current gain)", "α = β / (β + 1)", "Ie = Ic + Ib", "Ic = Is·e^(Vbe/Vt)·(1 + Vce/Va)", "gm = Ic / Vt"],
  calc: ["Current gain β", { "Ic (mA)": 2, "Ib (mA)": 0.01 }, (c, b) => c / b, ""] };
const mos = { f: ["Saturation: Id = ½·k'(W/L)·(Vgs − Vth)²", "Triode: Id = k'(W/L)·[(Vgs − Vth)Vds − Vds²/2]", "gm = k'(W/L)·(Vgs − Vth)", "Use magnitudes for PMOS"],
  calc: ["Saturation Id", { "k'W/L (mA/V²)": 1, "Vgs (V)": 3, "Vth (V)": 1 }, (k, g, t) => g > t ? 0.5 * k * (g - t) ** 2 : 0, "mA"] };
const jfet = { f: ["Id = Idss·(1 − Vgs/Vp)²", "gm = (2·Idss/|Vp|)·(1 − Vgs/Vp)"],
  calc: ["Id", { "Idss (mA)": 4, "Vgs (V)": -1, "Vp (V)": -2 }, (i, g, p) => Math.abs(g) < Math.abs(p) ? i * (1 - g / p) ** 2 : 0, "mA"] };
const diode = { f: ["I = Is·(e^(V/nVt) − 1)", "Vt = kT/q ≈ 25.9 mV at 300 K", "Dynamic resistance rd = nVt / I"],
  calc: ["rd", { "n": 1.75, "I (mA)": 10 }, (n, i) => n * 25.85 / i, "Ω"] };
const led = { f: ["Series resistor R = (Vs − Vf) / I", "Wavelength λ (nm) ≈ 1240 / Eg (eV)"],
  calc: ["Series resistor", { "Vs (V)": 5, "Vf (V)": 2, "I (mA)": 10 }, (s, v, i) => (s - v) / i * 1000, "Ω"] };
const gate = y => ({ f: [y, "Dynamic power P = α·C·Vdd²·f (α = activity factor)"],
  calc: ["Dynamic power", { "α": 0.5, "C (pF)": 10, "Vdd (V)": 5, "f (MHz)": 1 }, (a, c, v, f) => a * c * v * v * f, "µW"] });
const thy = f => ({ f, calc: ["Load current when on", { "Supply (V)": 100, "Device drop (V)": 1.5, "Load (Ω)": 1000 }, (s, d, r) => (s - d) / r * 1000, "mA"] });

export const formulas = {
  "Resistor": { f: ["R = ρL / A", "Ohm's law: I = V / R", "P = V·I"], calc: ["Current", { "V (V)": 5, "R (Ω)": 1000 }, (v, r) => v / r * 1000, "mA"] },
  "Capacitor": { f: ["C = εA / d", "Q = C·V", "i = C·dv/dt", "Charging: vc = V·(1 − e^(−t/RC))"], calc: ["Time constant τ = RC", { "R (kΩ)": 1, "C (µF)": 1 }, (r, c) => r * c, "ms"] },
  "Inductor": { f: ["L = μN²A / l", "v = L·di/dt", "Rise: i = (V/R)·(1 − e^(−tR/L))"], calc: ["Time constant τ = L/R", { "L (mH)": 100, "R (Ω)": 100 }, (l, r) => l / r, "ms"] },
  "Diode": diode, "Schottky diode": diode,
  "Zener (5.1 V)": { f: ["Rs = (Vin − Vz) / (Iz + IL)", "Pz = Vz·Iz"], calc: ["Series resistor Rs", { "Vin (V)": 12, "Vz (V)": 5.1, "Iz (mA)": 5, "IL (mA)": 10 }, (v, z, i, l) => (v - z) / (i + l) * 1000, "Ω"] },
  "TVS diode": { f: ["Peak pulse power Ppk = Vc·Ipp", "Vc = clamping voltage"], calc: ["Peak power", { "Vc (V)": 24, "Ipp (A)": 10 }, (v, i) => v * i, "W"] },
  "Varactor diode": {
  f: ["Cj = Cj0 / (1 + VR/Vj)^m", "LC tuning: f = 1 / (2π√(L·Cj))", "Tuning ratio = Cmax / Cmin", "m = 0.5 abrupt junction, m ≈ 0.33 linearly graded"],
  calc: ["Cj", { "Cj0 (pF)": 100, "VR (V)": 4, "Vj (V)": 0.7, "m": 0.5 }, (c0, vr, vj, m) => c0 / (1 + vr / vj) ** m, "pF"]
},
  "LED (red)": led, "LED (blue)": led,
  "Photodiode": { f: ["I = Is·(e^(V/nVt) − 1) − Iph", "Responsivity R = Iph / Popt"], calc: ["Responsivity", { "Iph (µA)": 50, "Popt (µW)": 100 }, (i, p) => i / p, "A/W"] },
  "Solar cell": { f: ["I = Iph − Is·(e^(V/nVt) − 1)", "FF = (Vmp·Imp) / (Voc·Isc)", "η = Pmax / Pin"], calc: ["Fill factor", { "Vmp (V)": 0.5, "Imp (A)": 2.7, "Voc (V)": 0.65, "Isc (A)": 3 }, (a, b, c, d) => a * b / (c * d), ""] },
  "Phototransistor": { f: ["Ic ≈ (β + 1)·Iph"], calc: ["Collector current", { "β": 300, "Iph (µA)": 5 }, (b, i) => (b + 1) * i / 1000, "mA"] },
  "Optocoupler": { f: ["CTR = (Ic / If) × 100 %"], calc: ["CTR", { "Ic (mA)": 10, "If (mA)": 10 }, (c, f) => c / f * 100, "%"] },
  "BJT NPN": bjt, "BJT PNP": bjt,
  "NMOS": mos, "PMOS": mos, "Power MOSFET": { f: [...mos.f.slice(0, 3), "Conduction loss P = I²·Rds(on)"], calc: ["Conduction loss", { "I (A)": 5, "Rds(on) (Ω)": 0.05 }, (i, r) => i * i * r, "W"] },
  "JFET N-channel": jfet, "JFET P-channel": jfet,
  "IGBT (simplified)": { f: ["Ic ≈ (1 + βpnp)·Id(MOS)", "Conduction loss P = Vce(on)·Ic"], calc: ["Conduction loss", { "Vce(on) (V)": 2, "Ic (A)": 10 }, (v, i) => v * i, "W"] },
  "CMOS NOT": gate("Y = A′"), "CMOS NAND": gate("Y = (A·B)′"), "CMOS NOR": gate("Y = (A + B)′"),
  "CMOS AND": gate("Y = A·B"), "CMOS OR": gate("Y = A + B"), "CMOS XOR": gate("Y = A′B + AB′"),
  "SCR (idealised)": thy(["Ia = (α2·Ig + Icbo1 + Icbo2) / (1 − α1 − α2)", "Latches on when α1 + α2 → 1"]),
  "TRIAC (idealised)": thy(["Phase control: Vrms = (Vm/√2)·√(1 − a/π + sin 2a / 2π)", "a = firing angle"]),
  "DIAC (idealised)": thy(["Turns on when |V| > Vbo", "Stays on while |I| > holding current"]),
  "UJT (textbook shape)": { f: ["η = R1 / (R1 + R2)", "Vp = η·Vbb + Vd", "Oscillator period T ≈ RC·ln(1 / (1 − η))"], calc: ["Peak voltage Vp", { "η": 0.6, "Vbb (V)": 10, "Vd (V)": 0.7 }, (n, v, d) => n * v + d, "V"] },
};