import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Load a package if it is installed, otherwise return null.
 * Tries ESM first, then CommonJS (which also honours NODE_PATH).
 */
export async function tryImport(name) {
  try {
    return await import(name);
  } catch {
    /* fall through */
  }
  try {
    return require(name);
  } catch {
    return null;
  }
}

export const unwrapDefault = (m) => (m && m.default ? m.default : m);
