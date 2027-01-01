// curve = { net, x, y: [names], xl, yl, xs, ys }. xs/ys fix signs and units.
const c = (net, x, y, xl, yl, o = {}) => ({ net: `Device\n${net}\n.end`, x, y: [].concat(y), xl, yl, ...o });
const mA = { ys: -1000 };

const diode = (model, vmax, vrev) => ({
  "Forward": c(`V1 a 0 0\nD1 a 0 M\n.model M D(${model})\n.dc V1 0 ${vmax} ${vmax / 100}`, "v(a)", "i(v1)", "V (V)", "I (mA)", mA),
  "Reverse": c(`V1 in 0 0\nR1 in a 100\nD1 a 0 M\n.model M D(${model})\n.dc V1 -${vrev} 0 ${vrev / 200}`, "v(a)", "i(v1)", "V (V)", "I (mA)", mA),
});

const bjt = (type, s) => {
  const m = `.model M ${type}(Is=1e-14 Bf=200 Vaf=100)`;
  const o = { xs: s };
  return {
    "Input": c(`Vce c 0 ${5 * s}\nVbe b 0 0\nQ1 c b 0 M\n${m}\n.dc Vbe 0 ${0.75 * s} ${0.005 * s}`, "v(b)", "i(vbe)", "|Vbe| (V)", "|Ib| (mA)", { ...o, ys: -1000 * s }),
    "Output": c(`Vce c 0 0\nIb 0 b ${10 * s}u\nQ1 c b 0 M\n${m}\n.dc Vce 0 ${5 * s} ${0.05 * s}`, "v(c)", "i(vce)", "|Vce| (V)", "|Ic| (mA), Ib = 10 uA", { ...o, ys: -1000 * s }),
    "Transfer": c(`Vce c 0 ${5 * s}\nVbe b 0 0\nQ1 c b 0 M\n${m}\n.dc Vbe 0 ${0.7 * s} ${0.005 * s}`, "v(b)", "i(vce)", "|Vbe| (V)", "|Ic| (mA)", { ...o, ys: -1000 * s }),
  };
};

// three-terminal voltage controlled devices: part(d, g) gives the netlist lines
const fet = (part, s, vg, g0, g1, vmax = 10) => ({
  "Output": c(`Vds d 0 0\nVgs g 0 ${vg * s}\n${part}\n.dc Vds 0 ${vmax * s} ${vmax / 100 * s}`, "v(d)", "i(vds)", "|Vds| or |Vce| (V)", `|I| (mA), |Vg| = ${Math.abs(vg)} V`, { xs: s, ys: -1000 * s }),
  "Transfer": c(`Vds d 0 ${vmax * s}\nVgs g 0 0\n${part}\n.dc Vgs ${g0 * s} ${g1 * s} ${(g1 - g0) / 100 * s}`, "v(g)", "i(vds)", "Vg (V, sign as for N-type)", "|I| (mA)", { xs: s, ys: -1000 * s }),
});

const MOS = `.model N NMOS(Level=1 Vto=1 Kp=200u Lambda=0.02)\n.model P PMOS(Level=1 Vto=-1 Kp=100u Lambda=0.02)`;
const inv = (i, o, n) => `Mp${n} ${o} ${i} vdd vdd P W=10u L=1u\nMn${n} ${o} ${i} 0 0 N W=5u L=1u`;
const nand = o => `M1 ${o} a vdd vdd P W=10u L=1u\nM2 ${o} b vdd vdd P W=10u L=1u\nM3 ${o} a m 0 N W=10u L=1u\nM4 m b 0 0 N W=10u L=1u`;
const nor = o => `M1 m a vdd vdd P W=20u L=1u\nM2 ${o} b m vdd P W=20u L=1u\nM3 ${o} a 0 0 N W=5u L=1u\nM4 ${o} b 0 0 N W=5u L=1u`;
const xor = `${inv("a", "an", "a")}\n${inv("b", "bn", "b")}
M1 p a vdd vdd P W=20u L=1u\nM2 out bn p vdd P W=20u L=1u\nM3 q an vdd vdd P W=20u L=1u\nM4 out b q vdd P W=20u L=1u
M5 out a r 0 N W=10u L=1u\nM6 r b 0 0 N W=10u L=1u\nM7 out an t 0 N W=10u L=1u\nM8 t bn 0 0 N W=10u L=1u`;
const gate = (body, bFixed) => ({
  "Transfer": c(`Vdd vdd 0 5\nVa a 0 0\nVb b 0 ${bFixed}\n${body}\n${MOS}\n.dc Va 0 5 0.05`, "v(a)", "v(out)", `Vin A (V), B = ${bFixed} V`, "Vout (V)"),
  "Timing": c(`Vdd vdd 0 5\nVa a 0 PULSE(0 5 2u 10n 10n 2u 4u)\nVb b 0 PULSE(0 5 4u 10n 10n 4u 8u)\n${body}\nCl out 0 1p\n${MOS}\n.tran 20n 8u`, "time", ["v(a)", "v(b)", "v(out)"], "Time (us)", "Voltage (V)", { xs: 1e6 }),
});

// idealised latching switch for SCR, TRIAC, DIAC
const latch = (vbo, gate, peak, both) => c(
  `Vs s 0 PWL(0 0 10m ${peak} 20m 0${both ? ` 30m -${peak} 40m 0` : ""})\nRs s x 1k\nVm x a 0\nIg 0 g ${gate}\nVg g 0 0
Bq q0 0 V = (abs(v(a)) > ${vbo} || abs(i(Vg)) > 5m || (v(q) > 0.5 && abs(i(Vm)) > 5m)) ? 1 : 0\nRq q0 q 1k\nCq q 0 1n
Ba a 0 I = v(a) * (1u + (v(q) > 0.5 ? 1 : 0))\n.tran 20u ${both ? 40 : 20}m 0 20u`, "v(a)", "i(vm)", "V across device (V)", "I (mA)", { ys: 1000 });

export const devices = {
  "Resistor": { "Output": c(`V1 a 0 0\nR1 a 0 1k\n.dc V1 0 10 0.1`, "v(a)", "i(v1)", "V (V)", "I (mA)", mA) },
  "Capacitor": { "Charging": c(`V1 in 0 PULSE(0 5 0 1u 1u 10m 20m)\nR1 in out 1k\nC1 out 0 1u\n.tran 20u 5m`, "time", "v(out)", "Time (ms)", "Vc (V)", { xs: 1000 }) },
  "Inductor": { "Current rise": c(`V1 in 0 PULSE(0 5 0 1u 1u 10m 20m)\nR1 in out 100\nL1 out 0 100m\n.tran 20u 5m`, "time", "i(v1)", "Time (ms)", "I (mA)", { xs: 1000, ...mA }) },
  "Diode": diode("Is=2.5n N=1.75 Rs=0.6 BV=100", 0.8, 110),
  "Zener (5.1 V)": diode("Is=1n BV=5.1 IBV=1m Rs=1", 0.8, 7),
  "Schottky diode": diode("Is=1u N=1.05 Rs=0.1 BV=40", 0.45, 45),
  "TVS diode": diode("Is=1n BV=15 IBV=1m Rs=0.2", 0.9, 18),
  "Varactor diode": {
  "C-V": c(`V1 a 0 PWL(0 0 10m 10)
D1 0 a M
.model M D(Is=1e-14 Cjo=100p Vj=0.7 M=0.5)
.tran 20u 10m 0.1m 20u`, "v(a)", "i(v1)", "Reverse voltage VR (V)", "Capacitance (pF)", { ys: -1e9 }),
},
  "LED (red)": diode("Is=1e-20 N=2 Rs=2 BV=5", 2.1, 6),
  "LED (blue)": diode("Is=1e-21 N=2.6 Rs=5 BV=5", 3.3, 6),
  "Photodiode": { "Output": c(`V1 a 0 0\nD1 a 0 M\nIl 0 a 0\n.model M D(Is=1n)\n.dc V1 -5 0 0.05`, "v(a)", "i(v1)", "V (V)", "I (uA), dark", { ys: -1e6 }),
    "Illuminated": c(`V1 a 0 0\nD1 a 0 M\nIl 0 a 50u\n.model M D(Is=1n)\n.dc V1 -5 0 0.05`, "v(a)", "i(v1)", "V (V)", "I (uA), photocurrent 50 uA", { ys: -1e6 }) },
  "Solar cell": { "Output": c(`V1 a 0 0\nD1 a 0 M\nIl 0 a 3\n.model M D(Is=1n N=1.2 Rs=0.02)\n.dc V1 0 0.75 0.005`, "v(a)", "i(v1)", "V (V)", "Current delivered (A)") },
  "Phototransistor": { "Output": c(`Vce c 0 0\nIl 0 b 5u\nQ1 c b 0 M\n.model M NPN(Bf=300 Vaf=80)\n.dc Vce 0 10 0.1`, "v(c)", "i(vce)", "Vce (V)", "Ic (mA), light = 5 uA base", mA) },
  "Optocoupler": { "Transfer": c(`I1 0 a 0\nD1 a s M\nVs s 0 0\nVcc c 0 5\nF1 c b Vs 0.005\nQ1 c b 0 Q\n.model M D(Is=1e-18 N=1.8)\n.model Q NPN(Bf=200)\n.dc I1 0 10m 0.1m`, "i(vs)", "i(vcc)", "LED current (mA)", "Collector current (mA)", { xs: 1000, ...mA }) },
  "BJT NPN": bjt("NPN", 1),
  "BJT PNP": bjt("PNP", -1),
  "NMOS": fet(`M1 d g 0 0 M W=5u L=1u\n.model M NMOS(Level=1 Vto=1 Kp=200u Lambda=0.02)`, 1, 3, 0, 5),
  "PMOS": fet(`M1 d g 0 0 M W=5u L=1u\n.model M PMOS(Level=1 Vto=-1 Kp=80u Lambda=0.02)`, -1, 3, 0, 5),
  "Power MOSFET": fet(`M1 d g 0 0 M W=1 L=1\n.model M NMOS(Level=1 Vto=3 Kp=2 Lambda=0.01 Rd=0.05)`, 1, 6, 0, 8),
  "JFET N-channel": fet(`J1 d g 0 M\n.model M NJF(Vto=-2 Beta=1m Lambda=0.02)`, 1, 0, -2.5, 0),
  "JFET P-channel": fet(`J1 d g 0 M\n.model M PJF(Vto=-2 Beta=1m Lambda=0.02)`, -1, 0, -2.5, 0),
  "IGBT (simplified)": fet(`M1 b g 0 0 M W=100u L=1u\nQ1 0 b d P\n.model M NMOS(Level=1 Vto=4 Kp=200u)\n.model P PNP(Bf=2 Is=1e-12)`, 1, 8, 0, 10),
  "CMOS NOT": gate(inv("a", "out", ""), 0),
  "CMOS NAND": gate(nand("out"), 5),
  "CMOS NOR": gate(nor("out"), 0),
  "CMOS AND": gate(`${nand("y")}\n${inv("y", "out", "o")}`, 5),
  "CMOS OR": gate(`${nor("y")}\n${inv("y", "out", "o")}`, 0),
  "CMOS XOR": gate(xor, 0),
  "SCR (idealised)": { "Output, no gate": latch(100, 0, 150), "Output, gate fired": latch(100, "10m", 150) },
  "TRIAC (idealised)": { "Output, no gate": latch(100, 0, 150, true), "Output, gate fired": latch(100, "10m", 150, true) },
  "DIAC (idealised)": { "Output": latch(32, 0, 60, true) },
  "UJT (textbook shape)": { "Input": c(`V1 x 0 0\nB1 e 0 V = pwl(v(x), 0,0, 0.01,7, 6,2, 20,3)\nRl e 0 1meg\n.dc V1 0 20 0.02`, "v(x)", "v(e)", "Emitter current (mA)", "Emitter voltage (V)") },
};

export function toPoints(result, d) {
  const get = n => result.data.find(s => s.name.toLowerCase() === n).values;
  const x = get(d.x), ys = d.y.map(get);
  return x.map((v, k) => ({ x: v * (d.xs ?? 1), ...Object.fromEntries(d.y.map((n, i) => [n, ys[i][k] * (d.ys ?? 1)])) }));
}