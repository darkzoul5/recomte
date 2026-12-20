import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createViteAssetHelper } from '../src/utils/vite-assets.js';

const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'recomte-vite-assets-'));
const manifestPath = path.join(rootDir, 'public', 'build', '.vite', 'manifest.json');
fs.mkdirSync(path.dirname(manifestPath), { recursive: true });

try {
  fs.writeFileSync(manifestPath, JSON.stringify({
    'src/client/filepond.js': {
      file: 'assets/filepond-entry.js',
      isEntry: true,
      imports: ['shared.js'],
      css: ['assets/entry.css']
    },
    'shared.js': {
      file: 'assets/shared.js',
      imports: ['core.js'],
      css: ['assets/shared.css', 'assets/common.css']
    },
    'core.js': {
      file: 'assets/core.js',
      css: ['assets/common.css']
    }
  }));

  const productionAssets = createViteAssetHelper({ rootDir, isDevelopment: false });
  const tags = productionAssets('src/client/filepond.js');
  assert.match(tags, /href="\/public\/build\/assets\/entry\.css"/);
  assert.match(tags, /href="\/public\/build\/assets\/shared\.css"/);
  assert.equal((tags.match(/assets\/common\.css/g) || []).length, 1);
  assert.match(tags, /rel="modulepreload" href="\/public\/build\/assets\/core\.js"/);
  assert.match(tags, /rel="modulepreload" href="\/public\/build\/assets\/shared\.js"/);
  assert.match(tags, /type="module" src="\/public\/build\/assets\/filepond-entry\.js"/);

  const developmentAssets = createViteAssetHelper({ isDevelopment: true });
  assert.match(developmentAssets('src/client/filepond.js'), /http:\/\/localhost:5173\/@vite\/client/);
  assert.match(developmentAssets('src/client/filepond.js'), /http:\/\/localhost:5173\/src\/client\/filepond\.js/);
  assert.throws(() => developmentAssets('../outside.js'), /Invalid Vite entry key/);

  fs.writeFileSync(manifestPath, '{invalid json');
  assert.throws(
    () => createViteAssetHelper({ rootDir, isDevelopment: false }),
    /is not valid JSON/
  );
} finally {
  fs.rmSync(rootDir, { recursive: true, force: true });
}

console.log('PASS: Vite asset helper resolves development and production assets');
