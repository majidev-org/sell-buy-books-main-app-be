import { Request, Response, NextFunction } from "express";
export async function validateToken(req: Request, res: Response, next: NextFunction) {
	console.log(req.method ,req.originalUrl );
	if (req.method == "GET" && req.url == "/") {
		next();
		return;
	}
	const authHeader = req.headers.authorization;
	console.log("🚀 -> file: validateToken.ts:4 -> validateToken -> authHeader:", authHeader);

	if (!authHeader) {
		return res.status(401).json({ message: "Authorization header missing" });
	}

	const token = authHeader.split(" ")[1];

	try {
		// Call the auth service to verify the token
		const response = await fetch("http://localhost:3001/auth/verify", {
			method: "POST",
			headers: { Authorization: `Bearer ${token}` }
		});

		const result = await response.json();
		if (!response.ok || !result.valid) {
			return res.status(403).json({ message: "Invalid or expired token" });
		}

		// Attach user info to the request
		(req as any).user = result.user;
		console.log((req as any).user);
		next();
	} catch (error) {
		console.error("Error during token validation:", error);
		return res.status(500).json({ message: "Internal server error" });
	}
}
