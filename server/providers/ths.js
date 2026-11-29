const DEFAULT_MOCK = {
  symbol: "600519",
  price: 1498.32,
  change: 6.21,
  changePct: 0.42,
  updatedAt: new Date().toISOString(),
  source: "mock"
};

function normalizeQuote(symbol, payload) {
  return {
    symbol,
    price: Number(payload.price ?? payload.last ?? 0),
    change: Number(payload.change ?? payload.delta ?? 0),
    changePct: Number(payload.changePct ?? payload.percent ?? 0),
    updatedAt: payload.updatedAt ?? new Date().toISOString(),
    source: "ths"
  };
}

export async function getThsQuote(symbol) {
  const mode = process.env.THS_API_MODE || "mock";

  if (mode !== "live") {
    return {
      ...DEFAULT_MOCK,
      symbol
    };
  }

  const baseUrl = process.env.THS_BASE_URL;
  const quotePath = process.env.THS_QUOTE_PATH || "/v1/quote";
  const token = process.env.THS_API_TOKEN;

  if (!baseUrl || !token) {
    throw new Error("THS live mode requires THS_BASE_URL and THS_API_TOKEN");
  }

  const url = `${baseUrl.replace(/\/$/, "")}${quotePath}?symbol=${encodeURIComponent(symbol)}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`THS API request failed: ${response.status} ${text}`);
  }

  const data = await response.json();
  return normalizeQuote(symbol, data);
}
