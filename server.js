// App Insights must be initialized before any other imports
const appInsights = require("applicationinsights");

if (process.env.APPLICATIONINSIGHTS_CONNECTION_STRING) {
  appInsights
    .setup(process.env.APPLICATIONINSIGHTS_CONNECTION_STRING)
    .setAutoDependencyCorrelation(true)
    .setAutoCollectRequests(true)
    .setAutoCollectPerformance(true)
    .setAutoCollectExceptions(true)
    .setAutoCollectDependencies(true)
    .setAutoCollectConsole(true, true)
    .setSendLiveMetrics(true)
    .start();

  console.log("Application Insights initialized");
} else {
  console.warn("APPLICATIONINSIGHTS_CONNECTION_STRING not set — telemetry disabled");
}

const express = require("express");
const https = require("https");

const app = express();
const PORT = process.env.PORT || 3000;

const client = appInsights.defaultClient;

app.use(express.json());
app.use(express.static("public"));

// ── Routes ────────────────────────────────────────────────────────────────────

// Normal request — auto-tracked by App Insights
app.get("/api/data", (req, res) => {
  const data = {
    message: "Hello from the server!",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  };

  client?.trackEvent({ name: "DataFetched", properties: { route: "/api/data" } });

  res.json(data);
});

// Slow endpoint — shows up in Performance blade with high latency
app.get("/api/slow", async (req, res) => {
  const delay = parseInt(req.query.ms) || 3000;

  await new Promise((resolve) => setTimeout(resolve, delay));

  client?.trackMetric({ name: "SlowEndpointDelay", value: delay });

  res.json({ message: `Responded after ${delay}ms delay`, delay });
});

// Error endpoint — shows up in Failures blade
app.get("/api/error", (req, res, next) => {
  const err = new Error("Intentional demo error for App Insights showcase");
  err.statusCode = 500;

  client?.trackException({ exception: err, properties: { route: "/api/error", intentional: "true" } });

  next(err);
});

// External dependency — outbound HTTP call tracked automatically
app.get("/api/external", (req, res, next) => {
  const url = "https://official-joke-api.appspot.com/random_joke";

  https
    .get(url, (apiRes) => {
      let body = "";
      apiRes.on("data", (chunk) => (body += chunk));
      apiRes.on("end", () => {
        try {
          const joke = JSON.parse(body);
          client?.trackEvent({ name: "ExternalApiCalled", properties: { api: "joke-api" } });
          res.json({ joke, source: url });
        } catch (e) {
          next(e);
        }
      });
    })
    .on("error", next);
});

// Custom event — manual telemetry
app.post("/api/event", (req, res) => {
  const { name = "UserAction", properties = {} } = req.body;

  client?.trackEvent({ name, properties: { ...properties, source: "manual" } });
  client?.trackMetric({ name: "CustomEventCount", value: 1 });

  console.log(`Custom event tracked: ${name}`, properties);

  res.json({ tracked: true, event: name });
});

// ── Error handler ─────────────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(err.statusCode || 500).json({ error: err.message });
});

// ── Start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
