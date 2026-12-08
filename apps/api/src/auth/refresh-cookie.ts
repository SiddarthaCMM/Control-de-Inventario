import type { CookieOptions, Request } from 'express';

export const REFRESH_COOKIE = 'refresh_token';
export const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 días, igual que el refresh token

/**
 * Opciones de la cookie del refresh token.
 * Por https (Render) la web y la API viven en subdominios distintos de onrender.com, que el
 * navegador trata como sitios distintos: la cookie debe ser SameSite=None y Secure o no se envía.
 * En local (http://localhost:5173 → :3000) es el mismo sitio y se mantiene Strict.
 */
export function refreshCookieOptions(req: Request): CookieOptions {
  const https = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return https
    ? { httpOnly: true, secure: true, sameSite: 'none', path: '/' }
    : { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
}
