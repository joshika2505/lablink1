import 'dotenv/config';
import { createApp } from '../server.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import type express from 'express';

// Cache the app instance across warm invocations (Vercel reuses function instances)
let appPromise: Promise<express.Express> | null = null;

function getApp(): Promise<express.Express> {
  if (!appPromise) {
    appPromise = createApp();
  }
  return appPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const app = await getApp();
  // Express app handles the request
  return new Promise<void>((resolve, reject) => {
    app(req as any, res as any, (err?: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
}
