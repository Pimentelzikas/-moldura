import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import appx from '../src/appx.js';

test('acha o logo do pacote e a pasta a partir do exe', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'appx-'));
  const dir = path.join(root, 'WindowsApps', 'Exemplo_1.0');
  fs.mkdirSync(path.join(dir, 'Assets'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'app'));
  fs.writeFileSync(path.join(dir, 'AppxManifest.xml'), '<Package><uap:VisualElements Square44x44Logo="Assets\\Logo.png"/></Package>');
  for (const f of ['Logo.scale-100.png', 'Logo.scale-200.png', 'Logo.targetsize-16.png', 'Logo.targetsize-48_altform-unplated.png', 'Logo.targetsize-48_contrast-black.png', 'LogoOutro.png']) fs.writeFileSync(path.join(dir, 'Assets', f), 'x');
  assert.equal(path.basename(appx.packageLogo(dir)), 'Logo.targetsize-48_altform-unplated.png');
  assert.equal(appx.packageDir(path.join(dir, 'app', 'Exemplo.exe')), dir);
  assert.equal(appx.packageDir(path.join(root, 'outro', 'x.exe')), null);
  assert.equal(appx.packageLogo(path.join(root, 'nada')), null);
  fs.rmSync(root, { recursive: true, force: true });
});
