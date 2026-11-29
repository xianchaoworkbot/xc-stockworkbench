import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getThsQuote } from "./providers/ths.js";

const app = express();
const port = Number(process.env.PORT || 3000);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "..", "public");

app.use(cors());
app.use(express.json());
app.use(express.static(publicDir));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

app.get("/api/quote", async (req, res) => {
  try {
    const symbol = String(req.query.symbol || "600519").trim();
    if (!symbol) {
      return res.status(400).json({ error: "symbol is required" });
    }

    const quote = await getThsQuote(symbol);
    return res.json(quote);
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "unknown error"
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(port, () => {
  console.log(`stock-workbench listening on http://localhost:${port}`);
});
