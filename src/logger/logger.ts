import { createLogger, format, transports,Logger } from "winston";
import "winston-daily-rotate-file"; // Import type definitions for DailyRotateFile

// Daily rotate file transport
const dailyRotateFileTransport = new transports.DailyRotateFile({
	filename: "logs/application-%DATE%.log", // Logs filename with date placeholder
	datePattern: "YYYY-MM-DD", // Rotate files daily
	zippedArchive: true, // Compress old log files
	maxSize: "20m", // Maximum file size before a new log file is created
	maxFiles: "14d" // Keep logs for 14 days
});

// Create logger instance
const logger: Logger = createLogger({
  level: "info", // Default log level
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.printf((info) => {
      const { timestamp, level, message } = info;
      return `${timestamp} [${level.toUpperCase()}]: ${message}`;
    })
  ),
  transports: [
    new transports.Console(), // Log to the console
    dailyRotateFileTransport // Log to rotated files
  ]
});

export { logger };