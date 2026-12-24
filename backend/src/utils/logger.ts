/**
 * logger.ts - A tiny logger so every message has a time and a level.
 * Never log passwords, tokens or full bank details.
 */
const stamp = () => new Date().toISOString();

export const logger = {
  info: (message: string, ...rest: unknown[]) => console.log(`[${stamp()}] INFO  ${message}`, ...rest),
  warn: (message: string, ...rest: unknown[]) => console.warn(`[${stamp()}] WARN  ${message}`, ...rest),
  error: (message: string, ...rest: unknown[]) => console.error(`[${stamp()}] ERROR ${message}`, ...rest),
};
