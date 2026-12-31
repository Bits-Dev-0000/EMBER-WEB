// Set NEXT_PUBLIC_REGISTRY_URL at build time to link the separate Forge Registry frontend.
export const REGISTRY_URL = (process.env.NEXT_PUBLIC_REGISTRY_URL || '').trim().replace(/\/+$/, '');
