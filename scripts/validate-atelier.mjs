import { readFileSync } from 'node:fs';
import { validateAtelierManifest } from '../src/protocol/validator.ts';

const targetPath = process.argv[2];
if (!targetPath) {
  console.error('Usage: npm run validate:atelier -- <path/to/atelier.json>');
  process.exit(1);
}

try {
  const raw = JSON.parse(readFileSync(targetPath, 'utf8'));
  const result = validateAtelierManifest(raw);
  if (result.valid && result.manifest) {
    console.log(
      `VALID (${result.manifest.protocol}): slug="${result.manifest.slug}" tier=${result.manifest.shelfTier} metrics=${result.manifest.metrics.length} viz=${result.manifest.visualizations.length}`
    );
    process.exit(0);
  } else {
    console.error(`INVALID atelier.json (${targetPath}):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
} catch (err) {
  console.error(`Failed to read/parse ${targetPath}: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
