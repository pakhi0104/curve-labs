const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");

const { MONGODB_URI, CLIENT_URL = "http://localhost:5173", PORT = 5000 } = process.env;

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: "20kb" }));

let saved; // database collection

app.get("/api/readings", async (req, res) => {
  const doc = await saved.findOne({ _id: String(req.query.id) });
  doc ? res.json(doc.rows) : res.status(404).json({ error: "Nothing saved yet" });
});

app.put("/api/readings", async (req, res) => {
  const { id, rows } = req.body || {};
  const ok = typeof id === "string" && id.length < 100 && Array.isArray(rows) && rows.length <= 100 &&
    rows.every(r => Array.isArray(r) && r.length === 2 && r.every(v => typeof v === "string"));
  if (!ok) return res.status(400).json({ error: "Invalid data" });
  await saved.updateOne({ _id: id }, { $set: { rows } }, { upsert: true });
  res.json({ saved: true });
});

new MongoClient(MONGODB_URI).connect().then(client => {
  saved = client.db("curvelabs").collection("readings");
  app.listen(PORT, () => console.log("API running on port " + PORT));
});