/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Annote les captures avec des cercles + numéros rouges.
 * Lit annotations.json et produit screenshots/annotated/<même-nom>.
 *
 * Les coordonnées dans annotations.json sont exprimées sur le viewport logique 1440x900,
 * mais les PNG sont 2x (deviceScaleFactor 2). Le script multiplie par le facteur réel.
 */
import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

const SRC_DIR = path.resolve(__dirname, 'screenshots');
const OUT_DIR = path.resolve(__dirname, 'screenshots', 'annotated');
const CONFIG = path.resolve(__dirname, 'annotations.json');
const RED = '#DC2626';
const STROKE = 6;
const LOGICAL_W = 1440;

type Anno =
  | { type: 'circle'; x: number; y: number; radius: number; label?: string }
  | { type: 'text'; x: number; y: number; content: string };

interface Config {
  [file: string]: { annotations: Anno[] };
}

function escapeXml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function buildSvg(annos: Anno[], w: number, h: number, scale: number): Buffer {
  const items = annos.map((a) => {
    if (a.type === 'circle') {
      const cx = a.x * scale, cy = a.y * scale, r = a.radius * scale;
      const stroke = STROKE * scale;
      const labelR = 22 * scale;
      // Cercle principal
      let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${RED}" stroke-width="${stroke}"/>`;
      // Pastille numéro à côté (en haut-droite du cercle)
      if (a.label) {
        const lx = cx + r * 0.85;
        const ly = cy - r * 0.85;
        svg += `<circle cx="${lx}" cy="${ly}" r="${labelR}" fill="${RED}" stroke="white" stroke-width="${4 * scale}"/>`;
        svg += `<text x="${lx}" y="${ly + 8 * scale}" font-family="Arial, sans-serif" font-size="${28 * scale}" font-weight="bold" fill="white" text-anchor="middle">${escapeXml(a.label)}</text>`;
      }
      return svg;
    }
    if (a.type === 'text') {
      return `<text x="${a.x * scale}" y="${a.y * scale}" font-family="Arial, sans-serif" font-size="${20 * scale}" fill="${RED}" font-weight="bold">${escapeXml(a.content)}</text>`;
    }
    return '';
  }).join('\n');
  return Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${items}</svg>`);
}

(async () => {
  console.log('🎨 Annotation des captures');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const config: Config = JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
  // Toutes les images sources (annotées ou pas → on copie les non-annotées telles quelles)
  const allFiles = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.png'));

  for (const file of allFiles) {
    const src = path.join(SRC_DIR, file);
    const dst = path.join(OUT_DIR, file);

    const cfg = config[file];
    if (!cfg || !cfg.annotations?.length) {
      // Pas d'annotation → copie simple
      fs.copyFileSync(src, dst);
      continue;
    }

    const meta = await sharp(src).metadata();
    const w = meta.width || 0, h = meta.height || 0;
    const scale = w / LOGICAL_W;
    const overlay = buildSvg(cfg.annotations, w, h, scale);

    await sharp(src).composite([{ input: overlay, top: 0, left: 0 }]).png().toFile(dst);
    console.log(`✏️  ${file}  (${cfg.annotations.length} annotation(s))`);
  }

  console.log('\n✅ Annotations terminées →', OUT_DIR);
})().catch((e) => { console.error('❌', e); process.exit(1); });
