<p align="center">
  <img src="logo.svg" alt="Curve Labs logo" width="120">
</p>

<h1 align="center">Curve Labs</h1>

A web dashboard for exploring the characteristic curves of electronic devices. Simulations run in the browser using an ngspice-based engine.

**Live demo:** [add your Render website link here](https://YOUR-SITE.onrender.com)

> The API runs on a free server, so the first Save or Load may take about a minute.

## Why Curve Labs?

Characteristic graphs in textbooks can be hard to understand from a static figure. Curve Labs lets you open a device, see its curves, read the related formulas and compare them with your own real-world readings.

## Who is it for?

- **Electronics and electrical students** who want to understand complex textbook graphs better
- **Lab students** who want to plot measured values and compare them with simulated curves
- **Exam aspirants** revising device characteristics and formulas
- **Teachers and hobbyists** who want a quick visual demonstration

## Features

**Explore devices**
- 31 devices: passives, diodes, optoelectronic devices, BJTs, FETs, IGBT, CMOS gates, thyristors and UJT
- Search box and device list grouped by category
- Input, output, transfer, forward, reverse and timing views, where applicable
- Hover over a graph to read exact values

**Learn the theory**
- Formulas for each device
- Calculator that solves for any one missing value, such as voltage, current or resistance

**Compare with real values**
- Enter 3 or more of your own readings to create a graph
- View it on top of the simulated curve, or hide the simulated curve
- Save and load your readings

**Comfortable to use**
- Dark and light themes
- Layout that adapts to laptop, tablet and mobile
- Animated intro screen

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React, Vite, Recharts |
| Simulation | eecircuit-engine (ngspice) |
| Backend | Node.js, Express |
| Database | MongoDB Atlas |
| Hosting | Render |

## Project structure

```
api/       Express API (server.js)
curves/    React app
  src/     App.jsx, devices.js, formulas.js, solve.js, Splash.jsx, App.css
```

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/readings?id=...` | Get saved points |
| PUT | `/api/readings` | Save points, body `{ "id": "...", "rows": [["x", "y"]] }` |

## Limitations

- Device models use generic example values, not specific part numbers.
- SCR, TRIAC, DIAC and IGBT use simplified models.
- The UJT curve is a textbook shape, not a device simulation.
- User readings are joined by a smooth line, not fitted to a device equation.
- There is no login. Saved readings are tied to the browser that saved them.

## What's next

We will try to improve these limitations in future versions.