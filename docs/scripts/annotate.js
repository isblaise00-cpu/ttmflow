const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const RAW_DIR = path.join(__dirname, '..', 'screenshots', 'raw');
const ANNOTATED_DIR = path.join(__dirname, '..', 'screenshots', 'annotated');
const CONFIG_PATH = path.join(__dirname, 'annotations-config.json');

fs.mkdirSync(ANNOTATED_DIR, { recursive: true });

// Charger la config d'annotations
let annotationsConfig = {};
try {
  annotationsConfig = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
} catch {
  console.log('⚠️  Pas de fichier annotations-config.json, copie simple des images');
}

function circleAnnotation(x, y, radius) {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="#DC2626" stroke-width="4" stroke-dasharray="8,4"/>`;
}

function numberBadge(x, y, number) {
  return `
    <circle cx="${x}" cy="${y}" r="20" fill="#DC2626" stroke="white" stroke-width="2"/>
    <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="white" font-size="16" font-weight="bold" font-family="Arial, sans-serif">${number}</text>
  `;
}

function arrowAnnotation(x1, y1, x2, y2) {
  return `
    <defs><marker id="ah_${x1}_${y1}" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
      <polygon points="0 0, 10 3.5, 0 7" fill="#DC2626"/>
    </marker></defs>
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#DC2626" stroke-width="3" marker-end="url(#ah_${x1}_${y1})"/>
  `;
}

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function labelAnnotation(x, y, text) {
  const safeText = escapeXml(text);
  const textWidth = text.length * 8 + 16;
  return `
    <rect x="${x - 8}" y="${y - 12}" width="${textWidth}" height="24" rx="4" fill="rgba(27,58,92,0.85)"/>
    <text x="${x + textWidth / 2 - 8}" y="${y + 2}" text-anchor="middle" fill="white" font-size="12" font-weight="600" font-family="Arial, sans-serif">${safeText}</text>
  `;
}

function buildSVG(width, height, annotations) {
  const elements = annotations.map(a => {
    switch (a.type) {
      case 'circle': return circleAnnotation(a.x, a.y, a.radius);
      case 'number': return numberBadge(a.x, a.y, a.number);
      case 'arrow': return arrowAnnotation(a.x1, a.y1, a.x2, a.y2);
      case 'label': return labelAnnotation(a.x, a.y, a.text);
      default: return '';
    }
  }).join('\n');

  return Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      ${elements}
    </svg>
  `);
}

async function annotateImage(filename) {
  const baseName = path.basename(filename, '.png');
  const inputPath = path.join(RAW_DIR, filename);
  const outputPath = path.join(ANNOTATED_DIR, filename);

  try {
    const image = sharp(inputPath);
    const metadata = await image.metadata();
    const w = metadata.width;
    const h = metadata.height;

    // Facteur de scale (les captures sont en 2x deviceScaleFactor)
    const scale = 2;

    const annotations = annotationsConfig[baseName];
    if (annotations && annotations.length > 0) {
      // Adapter les coordonnées au scale factor
      const scaled = annotations.map(a => {
        const sa = { ...a };
        if (sa.x !== undefined) sa.x = Math.round(sa.x * scale);
        if (sa.y !== undefined) sa.y = Math.round(sa.y * scale);
        if (sa.x1 !== undefined) sa.x1 = Math.round(sa.x1 * scale);
        if (sa.y1 !== undefined) sa.y1 = Math.round(sa.y1 * scale);
        if (sa.x2 !== undefined) sa.x2 = Math.round(sa.x2 * scale);
        if (sa.y2 !== undefined) sa.y2 = Math.round(sa.y2 * scale);
        if (sa.radius !== undefined) sa.radius = Math.round(sa.radius * scale);
        return sa;
      });

      const svgOverlay = buildSVG(w, h, scaled);

      await image
        .composite([{ input: svgOverlay, top: 0, left: 0 }])
        .toFile(outputPath);

      console.log(`✅ Annoté : ${baseName}.png (${annotations.length} annotations)`);
    } else {
      // Pas d'annotations → copier tel quel
      await image.toFile(outputPath);
      console.log(`📋 Copié (sans annotation) : ${baseName}.png`);
    }
  } catch (err) {
    console.log(`❌ Erreur annotation ${baseName}: ${err.message}`);
    // Fallback: copier le fichier brut
    try {
      fs.copyFileSync(inputPath, outputPath);
      console.log(`📋 Copié (fallback) : ${baseName}.png`);
    } catch {}
  }
}

async function run() {
  console.log('🎨 Annotation des captures TTMFlow...\n');

  const files = fs.readdirSync(RAW_DIR).filter(f => f.endsWith('.png')).sort();

  if (files.length === 0) {
    console.log('❌ Aucune capture trouvée dans', RAW_DIR);
    return;
  }

  console.log(`📁 ${files.length} captures à traiter\n`);

  for (const file of files) {
    await annotateImage(file);
  }

  console.log(`\n✅ Annotation terminée — ${files.length} fichiers traités`);
}

run().catch(err => {
  console.error('💥 Erreur:', err);
  process.exit(1);
});
