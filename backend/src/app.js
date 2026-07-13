const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");
const hpp = require("hpp");
const morgan = require("morgan");

const env = require("./config/env");
const routes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { apiLimiter } = require("./middleware/rateLimiter");
const logger = require("./utils/logger");

const app = express();

app.set("trust proxy", 1); // needed for correct req.ip behind a reverse proxy

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header at all (server-to-server calls, curl, health checks)
      // — nothing to check against, let it through.
      if (!origin) return callback(null, true);

      const normalized = origin.replace(/\/$/, "");
      if (env.clientUrls.includes(normalized)) {
        return callback(null, true);
      }

      logger.warn(
        `CORS rejected origin "${origin}". Allowed: [${env.clientUrls.join(", ")}]. ` +
          "If this is a legitimate deployment, add it to CLIENT_URL (comma-separated).",
      );
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(hpp());

if (env.nodeEnv !== "test") {
  app.use(morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }));
}

app.use("/api", apiLimiter);
app.use("/api", routes);

app.get("/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
