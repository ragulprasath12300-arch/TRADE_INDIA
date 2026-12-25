export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      status: "ERROR",
      message: "Method not allowed"
    });
  }

  const apiUrl = process.env.MARKET_DATA_API_URL;
  const apiKey = process.env.MARKET_DATA_API_KEY;

  if (!apiUrl || !apiKey) {
    return res.status(503).json({
      status: "NOT_CONFIGURED",
      message: "Market API is not connected yet"
    });
  }

  return res.status(501).json({
    status: "ADAPTER_REQUIRED",
    message: "Provider API mapping is still required"
  });
}