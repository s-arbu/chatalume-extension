import { readFileSync, writeFileSync } from 'node:fs';

const path = 'dist-testers/manifest.json';
const manifest = JSON.parse(readFileSync(path, 'utf8'));
manifest.name = 'Chatalume Tester Edition';
manifest.short_name = 'Chatalume Tester';
manifest.version_name = `${manifest.version} tester preview`;
manifest.action.default_title = 'Chatalume Tester Edition';
writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
