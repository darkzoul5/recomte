import fs from 'node:fs';
import path from 'node:path';
import {
  VITE_BUILD_PUBLIC_PATH,
  VITE_DEV_SERVER_URL
} from './vite-config.js';

const escapeAttribute = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll("'", '&#39;');

const validateEntryKey = (entryKey) => {
  if (
    typeof entryKey !== 'string'
    || entryKey.length === 0
    || entryKey.startsWith('/')
    || entryKey.includes('\\')
    || entryKey.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')
  ) {
    throw new Error(`Invalid Vite entry key: ${String(entryKey)}`);
  }

  return entryKey;
};

const toPublicAssetUrl = (file) => {
  if (
    typeof file !== 'string'
    || file.length === 0
    || file.startsWith('/')
    || file.includes('\\')
    || file.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')
  ) {
    throw new Error(`Invalid Vite asset path: ${String(file)}`);
  }

  const encodedPath = file.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  return `${VITE_BUILD_PUBLIC_PATH}${encodedPath}`;
};

const loadManifest = (rootDir) => {
  const manifestPath = path.join(rootDir, 'public', 'build', '.vite', 'manifest.json');
  let contents;

  try {
    contents = fs.readFileSync(manifestPath, 'utf8');
  } catch (error) {
    throw new Error(`Unable to read Vite manifest at ${manifestPath}`, { cause: error });
  }

  let manifest;
  try {
    manifest = JSON.parse(contents);
  } catch (error) {
    throw new Error(`Vite manifest at ${manifestPath} is not valid JSON`, { cause: error });
  }

  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error(`Vite manifest at ${manifestPath} must contain an object`);
  }

  return manifest;
};

const getManifestChunk = (manifest, key) => {
  const chunk = manifest[key];
  if (!chunk || typeof chunk !== 'object' || typeof chunk.file !== 'string') {
    throw new Error(`Vite manifest is missing a valid chunk for "${key}"`);
  }
  if (chunk.imports !== undefined && !Array.isArray(chunk.imports)) {
    throw new Error(`Vite manifest chunk "${key}" has invalid imports`);
  }
  if (chunk.css !== undefined && !Array.isArray(chunk.css)) {
    throw new Error(`Vite manifest chunk "${key}" has invalid CSS entries`);
  }

  return chunk;
};

const getImportedChunks = (manifest, entryKey) => {
  const visited = new Set([entryKey]);
  const imported = [];

  const visit = (key) => {
    const chunk = getManifestChunk(manifest, key);
    for (const importedKey of chunk.imports || []) {
      if (typeof importedKey !== 'string') {
        throw new Error(`Vite manifest chunk "${key}" has a non-string import`);
      }
      if (visited.has(importedKey)) continue;

      visited.add(importedKey);
      visit(importedKey);
      imported.push({ key: importedKey, chunk: getManifestChunk(manifest, importedKey) });
    }
  };

  visit(entryKey);
  return imported;
};

export const createViteAssetHelper = ({ rootDir, isDevelopment }) => {
  if (isDevelopment) {
    return (entryKey) => {
      const safeEntryKey = validateEntryKey(entryKey)
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      const origin = escapeAttribute(VITE_DEV_SERVER_URL);
      return [
        `<script type="module" src="${origin}/@vite/client"></script>`,
        `<script type="module" src="${origin}/${safeEntryKey}"></script>`
      ].join('\n');
    };
  }

  if (typeof rootDir !== 'string' || rootDir.length === 0) {
    throw new Error('A project root is required to load the Vite manifest');
  }

  const manifest = loadManifest(rootDir);

  return (entryKey) => {
    const safeEntryKey = validateEntryKey(entryKey);
    const entry = getManifestChunk(manifest, safeEntryKey);
    if (entry.isEntry !== true) {
      throw new Error(`Vite manifest key "${safeEntryKey}" is not an entry point`);
    }

    const importedChunks = getImportedChunks(manifest, safeEntryKey);
    const cssFiles = new Set();
    for (const chunk of [entry, ...importedChunks.map(({ chunk: importedChunk }) => importedChunk)]) {
      for (const cssFile of chunk.css || []) {
        cssFiles.add(cssFile);
      }
    }

    const tags = [];
    for (const cssFile of cssFiles) {
      const href = escapeAttribute(toPublicAssetUrl(cssFile));
      tags.push(`<link rel="stylesheet" href="${href}">`);
    }
    for (const { chunk } of importedChunks) {
      const href = escapeAttribute(toPublicAssetUrl(chunk.file));
      tags.push(`<link rel="modulepreload" href="${href}">`);
    }

    const src = escapeAttribute(toPublicAssetUrl(entry.file));
    tags.push(`<script type="module" src="${src}"></script>`);
    return tags.join('\n');
  };
};
