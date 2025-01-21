import express, { Express, NextFunction, Request, Response, urlencoded } from "express";
import { config } from "dotenv";
import cors from "cors";
import helmet from "helmet";
import http from "http";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";
import { services } from "./routes/services.route.js";
import rateLimit from "express-rate-limit";
import { logger } from "./logger/logger.js";
import { validateToken } from "./middlewares/validateToken.js";

const Limitter = rateLimit;
config();
const app: Express = express();
const PORT: number = parseInt(process.env.PORT || "3000", 10);

// Middleware setup

// app.use(express.json());
app.use(urlencoded({ extended: true }));
app.use(
	cors({
		origin: "*",
		methods: ["GET", "POST", "PUT", "DELETE"]
	})
);
app.use(helmet());
// Disable "X-Powered-By"
app.disable("x-powered-by");

// Create a Morgan stream to direct logs to Winston
const morganStream = {
	write: (message: string) => logger.info(message.trim()) // Send logs to Winston
};

// Disable default Morgan console logging and only use Winston
app.use(morgan("combined", { stream: morganStream }));

// Capture every request and response

app.use((req: Request, res: Response, next: NextFunction) => {
	console.log(`[Proxy Request] ${req.method} ${req.originalUrl} ${JSON.stringify(req.body)}`);
	next();
});
async function isServiceRunning(url: string): Promise<boolean> {
	try {
		console.log(`isServiceRunning ${url}`);
		console.log(url + "/health");
		const response = await fetch(url + "/health", { method: "HEAD" }); // Use HEAD for minimal data transfer
		return response.ok; // Returns true if the response status is 2xx or 3xx
	} catch (error) {
		return false;
	}
}
// Apply rate limiting and proxy middleware
services.forEach(async ({ route, target, rateLimit, authRequired }, index) => {
	// const isAvailable = await isServiceRunning(services[index].target);
	// if (!isAvailable) return;
	// console.log(services[index].target + " -> isAvailable:", isAvailable);
	const proxyOptions = {
		target,
		changeOrigin: true,
		timeout: 120000,
		pathRewrite: { [`^${route}`]: "" },
		logLevel: "debug", // Enable detailed logs  plugins: [simpleRequestLogger],

		on: {
			proxyReq(proxyReq: http.ClientRequest, req: Request) {
				// Add user info to the proxy request headers or body
				if ((req as any).user) {
					const user = (req as any).user;
					// For example, add user info to the headers
					proxyReq.setHeader("X-User-Email", user.email);
				}
				console.log("Proxying request with user info:", req.body);
			},
			proxyRes(proxyRes: http.IncomingMessage, req: Request, res: Response) {
				console.log(`Proxy response status: ${proxyRes.statusCode}`);
			}
		}
	};

	const proxyMiddleware = createProxyMiddleware(proxyOptions);
	if (authRequired) {
		if (rateLimit) {
			app.use(route, validateToken, Limitter(rateLimit), proxyMiddleware);
		} else {
			app.use(route, validateToken, proxyMiddleware);
		}
	} else {
		if (rateLimit) {
			app.use(route, Limitter(rateLimit), proxyMiddleware);
		} else {
			app.use(route, proxyMiddleware);
		}
	}
});

// Start the server
app.listen(PORT, () => {
	logger.info(`Server running on http://localhost:${PORT}`);
});

// Error-handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
	logger.error(err.stack || "Unknown error");
	res.status(500).json({ message: "Internal Server Error" });
});

// Handle graceful shutdown
process.on("SIGINT", () => {
	logger.info("Shutting down server...");
	process.exit(0);
});
