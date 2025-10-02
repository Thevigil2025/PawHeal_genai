// server/index.ts

import 'dotenv/config'; // MUST BE THE FIRST LINE to load GEMINI_API_KEY
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes"; // Assumed function to register routes like /api/chat
import { setupVite, serveStatic, log } from "./vite";
import chatRouter from "./chat.routes"; // Import the new chat router

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// 💡 NEW: Register the chat route under the /api/chat path
app.use('/api/chat', chatRouter); 

// Top-level sanitize function (Existing code)
const sanitize = (obj: any): any => {
    if (!obj || typeof obj !== "object") return obj;

    if (Array.isArray(obj)) {
        return obj.map(sanitize);
    } else {
        const copy: Record<string, any> = { ...obj };
        delete copy.emergencyContact;
        Object.keys(copy).forEach(key => {
            copy[key] = sanitize(copy[key]);
        });
        return copy;
    }
};

// Middleware to remove emergencyContact from responses (Existing code)
app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;

    res.json = function (bodyJson: any): Response<any> {
        bodyJson = sanitize(bodyJson);
        capturedJsonResponse = bodyJson;
        return originalResJson.call(res, bodyJson);
    };

    res.on("finish", () => {
        const duration = Date.now() - start;
        if (path.startsWith("/api")) {
            let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
            if (capturedJsonResponse) {
                logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
            }
            if (logLine.length > 80) {
                logLine = logLine.slice(0, 79) + "…";
            }
            log(logLine);
        }
    });

    next();
});

(async () => {
    // Note: If registerRoutes already handles all routes, remove or adjust the chatRouter import/use above
    const server = await registerRoutes(app); 

    // Error handler (Existing code, slightly cleaned)
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
        const status = err.status || err.statusCode || 500;
        const message = err.message || "Internal Server Error";

        // Log the error to the server console for debugging
        console.error("Caught unhandled error:", err); 
        
        res.status(status).json({ message });
    });

    // Setup Vite in development (Existing code)
    if (app.get("env") === "development") {
        await setupVite(app, server);
    } else {
        serveStatic(app);
    }

    // 💡 NEW: Use port 5001 to prevent 'EADDRINUSE' errors
    const port = parseInt(process.env.PORT || "5001", 10); 

    server.listen(port, () => {
        log(`Server running on http://127.0.0.1:${port}`);
    });
})();