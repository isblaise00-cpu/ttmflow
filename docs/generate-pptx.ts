/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Génère docs/presentation/TTMFlow_Presentation.pptx (42 slides).
 * Lit les captures annotées dans docs/screenshots/annotated/.
 */
import PptxGenJS from 'pptxgenjs';
import * as fs from 'fs';
import * as path from 'path';

const ANN_DIR = path.resolve(__dirname, 'screenshots', 'annotated');
const OUT = path.resolve(__dirname, 'presentation', 'TTMFlow_Presentation.pptx');

const COLOR = {
  navy: '1B3A5C',
  blue: '2E75B6',
  blueLight: 'DBE9F4',
  white: 'FFFFFF',
  red: 'DC2626',
  green: '16A34A',
  orange: 'EA580C',
  slate: '334155',
  slateLight: '64748B',
  bgLight: 'F8FAFC',
};

const FONT = 'Calibri';
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

function img(name: string): string | null {
  const p = path.join(ANN_DIR, name);
  return fs.existsSync(p) ? p : null;
}

// ---- helpers réutilisables ----
function darkBg(slide: PptxGenJS.Slide, pptx: PptxGenJS) {
  slide.background = { color: COLOR.navy };
  // Bande dégradée simulée par 2 rectangles
  slide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 0, w: SLIDE_W, h: SLIDE_H,
    fill: { color: COLOR.navy }, line: { type: 'none' },
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 0, y: SLIDE_H * 0.55, w: SLIDE_W, h: SLIDE_H * 0.45,
    fill: { color: COLOR.blue, transparency: 50 }, line: { type: 'none' },
  });
}

function lightHeader(slide: PptxGenJS.Slide, pptx: PptxGenJS, title: string, subtitle?: string) {
  slide.background = { color: COLOR.white };
  slide.addShape(pptx.ShapeType.rect, {
    x: 0, y: 0, w: SLIDE_W, h: 0.9,
    fill: { color: COLOR.navy }, line: { type: 'none' },
  });
  slide.addText(title, {
    x: 0.5, y: 0.15, w: SLIDE_W - 1, h: 0.6,
    fontFace: FONT, fontSize: 24, bold: true, color: COLOR.white,
  });
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.5, y: 1.0, w: SLIDE_W - 1, h: 0.4,
      fontFace: FONT, fontSize: 14, color: COLOR.slateLight, italic: true,
    });
  }
}

function imageOrPlaceholder(
  slide: PptxGenJS.Slide,
  pptx: PptxGenJS,
  filename: string,
  opts: { x: number; y: number; w: number; h: number },
) {
  const p = img(filename);
  if (p) {
    slide.addImage({ path: p, ...opts });
  } else {
    slide.addShape(pptx.ShapeType.rect, {
      ...opts,
      fill: { color: 'E5E7EB' },
      line: { color: '9CA3AF', width: 2, dashType: 'dash' },
    });
    slide.addText(`Capture à venir\n${filename}`, {
      ...opts,
      align: 'center', valign: 'middle', fontFace: FONT, fontSize: 16, color: '6B7280', italic: true,
    });
  }
}

async function build() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = 'TTMFlow — Présentation';
  pptx.author = 'TTMFlow';
  pptx.company = 'Qlluscom';

  // --- SLIDE 1 : titre ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('TTMFlow', {
      x: 1, y: 2.4, w: SLIDE_W - 2, h: 1.2,
      fontFace: FONT, fontSize: 72, bold: true, color: COLOR.white, align: 'center',
    });
    s.addText('Plateforme Intelligente de Pilotage du Time-To-Market', {
      x: 1, y: 3.7, w: SLIDE_W - 2, h: 0.6,
      fontFace: FONT, fontSize: 22, color: COLOR.white, align: 'center',
    });
    s.addText('Ouvrir  •  Suivre  •  Lancer vos projets sur le marché', {
      x: 1, y: 4.4, w: SLIDE_W - 2, h: 0.5,
      fontFace: FONT, fontSize: 16, color: COLOR.blueLight, align: 'center', italic: true,
    });
    s.addText('Confidentiel — Mai 2026', {
      x: 1, y: 6.7, w: SLIDE_W - 2, h: 0.4,
      fontFace: FONT, fontSize: 12, color: COLOR.blueLight, align: 'center',
    });
  }

  // --- SLIDE 2 : agenda ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('Agenda', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 36, bold: true, color: COLOR.navy,
    });
    const items = [
      { n: '1', t: 'Présentation Investisseurs', s: 'Vision, marché, business model' },
      { n: '2', t: 'Guide Utilisateur — Espace Owner', s: 'Créer, documenter et soumettre vos projets TTM' },
      { n: '3', t: 'Guide Utilisateur — Espace Comité', s: 'Examiner, challenger et statuer sur les projets' },
    ];
    items.forEach((it, i) => {
      const y = 2.0 + i * 1.4;
      s.addShape(pptx.ShapeType.ellipse, {
        x: 1.0, y, w: 0.9, h: 0.9,
        fill: { color: COLOR.blue }, line: { type: 'none' },
      });
      s.addText(it.n, {
        x: 1.0, y, w: 0.9, h: 0.9,
        fontFace: FONT, fontSize: 32, bold: true, color: COLOR.white, align: 'center', valign: 'middle',
      });
      s.addText(`Partie ${it.n} — ${it.t}`, {
        x: 2.2, y: y + 0.05, w: 9, h: 0.5,
        fontFace: FONT, fontSize: 22, bold: true, color: COLOR.navy,
      });
      s.addText(it.s, {
        x: 2.2, y: y + 0.55, w: 9, h: 0.4,
        fontFace: FONT, fontSize: 14, color: COLOR.slateLight,
      });
    });
  }

  // ===================== PARTIE 1 — INVESTISSEURS =====================

  // --- SLIDE 3 : LE PROBLÈME ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('Le Problème', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 36, bold: true, color: COLOR.white,
    });
    const probs = [
      { i: '⚠', t: 'Gestion fragmentée', d: 'Excel, emails, réunions non tracées — la donnée TTM se perd à chaque jalon.' },
      { i: '✗', t: 'Aucune traçabilité', d: 'Les décisions GO / NOGO aux jalons critiques ne sont nulle part historisées.' },
      { i: '✦', t: 'Pas d\'outil africain', d: 'En Afrique de l\'Ouest, aucune solution ne standardise le processus TTM.' },
    ];
    probs.forEach((p, i) => {
      const y = 2.0 + i * 1.6;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 1.0, y, w: 11.3, h: 1.3,
        fill: { color: COLOR.white, transparency: 10 }, line: { type: 'none' }, rectRadius: 0.1,
      });
      s.addText(p.i, {
        x: 1.2, y, w: 1.0, h: 1.3,
        fontFace: FONT, fontSize: 48, bold: true, color: COLOR.red, align: 'center', valign: 'middle',
      });
      s.addText(p.t, {
        x: 2.4, y: y + 0.15, w: 9.5, h: 0.5,
        fontFace: FONT, fontSize: 20, bold: true, color: COLOR.navy,
      });
      s.addText(p.d, {
        x: 2.4, y: y + 0.65, w: 9.5, h: 0.6,
        fontFace: FONT, fontSize: 14, color: COLOR.slate,
      });
    });
  }

  // --- SLIDE 4 : LA SOLUTION ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('TTMFlow — La Solution', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 36, bold: true, color: COLOR.white,
    });
    const pillars = [
      { i: '⚙', t: 'Gouvernance structurée', d: 'Jalons T-1 → T4, matrice par modèle (Product / Infra / Other)' },
      { i: '➜', t: 'Routage automatique', d: 'Chaque jalon est dirigé vers le bon comité (MTTM, Commercial, Technique, CAB, OTTM)' },
      { i: '◉', t: 'Sessions interactives', d: 'Comités en temps réel : chat, vote, présence, PV automatique' },
      { i: '★', t: 'Intelligence décisionnelle', d: 'Analyse des historiques, recommandations IA pour les jalons critiques' },
    ];
    pillars.forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 0.8 + col * 6.2;
      const y = 1.7 + row * 2.5;
      s.addShape(pptx.ShapeType.roundRect, {
        x, y, w: 5.8, h: 2.2,
        fill: { color: COLOR.white }, line: { type: 'none' }, rectRadius: 0.15,
      });
      s.addText(p.i, {
        x: x + 0.2, y: y + 0.2, w: 1.0, h: 1.0,
        fontFace: FONT, fontSize: 40, bold: true, color: COLOR.blue, align: 'center', valign: 'middle',
      });
      s.addText(p.t, {
        x: x + 1.3, y: y + 0.25, w: 4.4, h: 0.5,
        fontFace: FONT, fontSize: 18, bold: true, color: COLOR.navy,
      });
      s.addText(p.d, {
        x: x + 1.3, y: y + 0.85, w: 4.4, h: 1.2,
        fontFace: FONT, fontSize: 13, color: COLOR.slate,
      });
    });
  }

  // --- SLIDE 5 : COMMENT ÇA MARCHE ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('Le Processus TTM en 1 minute', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.7,
      fontFace: FONT, fontSize: 32, bold: true, color: COLOR.navy,
    });
    const steps = [
      'Ouverture\nTTM',
      'Modèle\n+ Track',
      'Documentation\n(livrables)',
      'Soumission\ncomité',
      'Session\nInteractive',
      'Vote\nGO / NOGO',
      'Jalon\nsuivant',
      'T4\nClôture',
    ];
    const startX = 0.4, y = 3.0, boxW = 1.45, boxH = 1.45, gap = 0.18;
    steps.forEach((t, i) => {
      const x = startX + i * (boxW + gap);
      s.addShape(pptx.ShapeType.roundRect, {
        x, y, w: boxW, h: boxH,
        fill: { color: COLOR.blue }, line: { type: 'none' }, rectRadius: 0.1,
      });
      s.addText(t, {
        x, y, w: boxW, h: boxH,
        fontFace: FONT, fontSize: 11, bold: true, color: COLOR.white, align: 'center', valign: 'middle',
      });
      if (i < steps.length - 1) {
        s.addShape(pptx.ShapeType.triangle, {
          x: x + boxW + 0.02, y: y + boxH / 2 - 0.08, w: 0.16, h: 0.16,
          fill: { color: COLOR.blue }, line: { type: 'none' }, rotate: 90,
        });
      }
    });
    s.addText(
      'Chaque étape est tracée, datée, et associée à des votes formels. Aucune décision ne se perd.',
      { x: 0.7, y: 5.3, w: SLIDE_W - 1.4, h: 0.6, fontFace: FONT, fontSize: 14, color: COLOR.slateLight, italic: true, align: 'center' },
    );
  }

  // ---- helper : bandeau "Comment ça s'utilise" sous une capture ----
  const usagePanel = (
    s: PptxGenJS.Slide,
    actions: string[],
    note: string,
  ) => {
    // panneau actions à droite
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.6, y: 1.5, w: 4.4, h: 4.5,
      fill: { color: COLOR.bgLight }, line: { color: COLOR.blueLight, width: 1 }, rectRadius: 0.12,
    });
    s.addText('🎯 Actions clés', {
      x: 8.8, y: 1.6, w: 4.0, h: 0.4,
      fontFace: FONT, fontSize: 14, bold: true, color: COLOR.navy,
    });
    const bullets = actions.map((a) => ({
      text: a,
      options: { fontSize: 11, color: COLOR.slate, bullet: { type: 'number' }, paraSpaceAfter: 4 },
    }));
    s.addText(bullets as any, {
      x: 8.8, y: 2.05, w: 4.0, h: 3.9,
      fontFace: FONT, valign: 'top',
    });
    // bandeau note en bas
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.7, y: 6.2, w: SLIDE_W - 1.4, h: 0.95,
      fill: { color: COLOR.blueLight }, line: { type: 'none' }, rectRadius: 0.1,
    });
    s.addText([
      { text: '💡 À retenir — ', options: { bold: true, color: COLOR.blue, fontSize: 13 } },
      { text: note, options: { fontSize: 12, color: COLOR.navy } },
    ], {
      x: 0.9, y: 6.25, w: SLIDE_W - 1.8, h: 0.85,
      fontFace: FONT, valign: 'middle',
    });
  };

  // --- SLIDE 6 : Capture Dashboard Owner ---
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Vue Owner — Tableau de bord', 'Une vision en temps réel de tous vos projets TTM');
    imageOrPlaceholder(s, pptx, '02_dashboard_owner.png', { x: 0.4, y: 1.5, w: 8.0, h: 4.5 });
    usagePanel(s, [
      'Bouton "+ Nouveau projet" en haut à droite pour démarrer un TTM',
      'Cartes de KPI : total, en cours, validés, taux d\'avancement',
      'Liste des projets récents — clic pour ouvrir le détail',
      'Filtres rapides par statut, comité, jalon courant',
    ], 'Page d\'accueil après connexion en tant qu\'Owner. C\'est votre cockpit pour tous vos projets TTM.');
  }

  // --- SLIDE 7 : Création TTM ---
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Création d\'un TTM en 30 secondes', 'Modèle + Track + Description = projet structuré');
    imageOrPlaceholder(s, pptx, '03_creation_ttm.png', { x: 0.4, y: 1.5, w: 8.0, h: 4.5 });
    usagePanel(s, [
      'Choisir le modèle (Product / Infra / Others)',
      'Choisir le track (Full / Fast / Super Fast)',
      'Saisir titre + description (≥ 20 caractères)',
      'Valider — les jalons sont créés automatiquement',
    ], 'Le modèle détermine quels comités voteront ; le track détermine combien de jalons.');
  }

  // --- SLIDE 8 : Détail projet & jalons ---
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Suivi en temps réel', 'Timeline des jalons, votes, livrables et risques sur une seule page');
    imageOrPlaceholder(s, pptx, '04_detail_projet.png', { x: 0.4, y: 1.5, w: 8.0, h: 4.5 });
    usagePanel(s, [
      'Timeline horizontale des jalons T-1 → T4',
      'Onglets : Livrables, Votes, Risques, Sessions',
      'Bouton "Soumettre" disponible quand le jalon est documenté',
      'Historique audité de toutes les actions',
    ], 'Cette page concentre tout ce qu\'il faut savoir sur un projet : qui a voté quoi, quand, pourquoi.');
  }

  // --- SLIDE 9 : Espace comité (2 captures côte à côte) ---
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Décision Interactive du Comité', 'Liste des projets soumis + panneau de vote contextualisé');
    imageOrPlaceholder(s, pptx, '05_espace_comite.png', { x: 0.4, y: 1.5, w: 4.0, h: 4.5 });
    imageOrPlaceholder(s, pptx, '06_vote_panel.png', { x: 4.5, y: 1.5, w: 3.9, h: 4.5 });
    usagePanel(s, [
      'Liste à gauche : projets en attente de votre comité',
      'Clic "Examiner" → vue livrables détaillée',
      'Panneau de vote à droite : GO / NOGO / INPUTS',
      'Commentaire obligatoire pour NOGO et INPUTS',
    ], 'Votre boîte de réception décisionnelle. Triée par urgence et par jalon courant.');
  }

  // --- SLIDE 10 : Sessions Teams-like ---
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Sessions de Comité en Temps Réel', 'Chat, vote, présence et PV automatique');
    imageOrPlaceholder(s, pptx, '07_session_teams.png', { x: 0.4, y: 1.5, w: 8.0, h: 4.5 });
    usagePanel(s, [
      'Lien "Rejoindre la session" envoyé par notification',
      'Chat live + indicateur de présence des membres',
      'Vote synchronisé visible par tous en direct',
      'PV généré automatiquement à la clôture',
    ], 'Pour les comités à distance. Le PV horodaté remplace les CR Word manuels.');
  }

  // --- SLIDE 11 : Analytics ---
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Intelligence Décisionnelle', 'KPI consolidés, répartitions par modèle, statut, comité');
    imageOrPlaceholder(s, pptx, '08_dashboard_direction.png', { x: 0.4, y: 1.5, w: 8.0, h: 4.5 });
    usagePanel(s, [
      'KPI globaux : projets actifs, taux GO, délai moyen par jalon',
      'Répartition par modèle (Product / Infra / Others)',
      'Charge par comité — détection des goulots',
      'Export CSV / PDF pour le COMEX',
    ], 'Vue Direction (rôle ADMIN ou OBSERVER). Lecture seule, alimentée en temps réel par les votes.');
  }

  // --- SLIDE 12 : Différenciation ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('Pourquoi TTMFlow et pas Jira/Asana ?', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 32, bold: true, color: COLOR.navy,
    });
    const rows: any[][] = [
      [
        { text: 'Fonctionnalité', options: { bold: true, color: COLOR.white, fill: { color: COLOR.navy }, align: 'left' } },
        { text: 'Jira', options: { bold: true, color: COLOR.white, fill: { color: COLOR.navy }, align: 'center' } },
        { text: 'Asana', options: { bold: true, color: COLOR.white, fill: { color: COLOR.navy }, align: 'center' } },
        { text: 'TTMFlow', options: { bold: true, color: COLOR.white, fill: { color: COLOR.blue }, align: 'center' } },
      ],
      ...[
        ['Jalons T-1 à T4 (matrice gouvernance)', '✗', '✗', '✓'],
        ['Routage automatique vers comités', '✗', '✗', '✓'],
        ['Vote formel GO / NOGO / INPUTS', '✗', '✗', '✓'],
        ['Sessions interactives Teams-like', '✗', '✗', '✓'],
        ['IA décisionnelle sur historiques', '✗', '✗', '✓'],
        ['Adapté Afrique de l\'Ouest', '✗', '✗', '✓'],
      ].map((r) => r.map((c, idx) => ({
        text: c,
        options: idx === 0
          ? { bold: false, color: COLOR.slate, align: 'left' }
          : c === '✓'
            ? { bold: true, color: COLOR.green, align: 'center', fontSize: 20 }
            : { bold: true, color: COLOR.red, align: 'center', fontSize: 18 },
      }))),
    ];
    s.addTable(rows, {
      x: 0.7, y: 1.6, w: SLIDE_W - 1.4, colW: [5.4, 2.0, 2.0, 2.5],
      fontFace: FONT, fontSize: 14, color: COLOR.slate,
      border: { type: 'solid', pt: 1, color: COLOR.blueLight }, rowH: 0.5,
    });
  }

  // --- SLIDE 13 : MARCHÉ ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('Marché Adressable', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 32, bold: true, color: COLOR.navy,
    });
    const cards = [
      { v: '5', l: 'Opérateurs télécom majeurs', d: 'Afrique de l\'Ouest' },
      { v: '120+', l: 'Banques UEMOA', d: 'Cible secteur financier' },
      { v: '50+', l: 'Grandes entreprises BF', d: 'Identifiées (Burkina Faso)' },
    ];
    cards.forEach((c, i) => {
      const x = 0.7 + i * 4.2;
      s.addShape(pptx.ShapeType.roundRect, {
        x, y: 2.0, w: 3.9, h: 3.5,
        fill: { color: COLOR.blueLight }, line: { color: COLOR.blue, width: 2 }, rectRadius: 0.15,
      });
      s.addText(c.v, {
        x, y: 2.3, w: 3.9, h: 1.3,
        fontFace: FONT, fontSize: 64, bold: true, color: COLOR.blue, align: 'center',
      });
      s.addText(c.l, {
        x, y: 3.7, w: 3.9, h: 0.6,
        fontFace: FONT, fontSize: 16, bold: true, color: COLOR.navy, align: 'center',
      });
      s.addText(c.d, {
        x, y: 4.4, w: 3.9, h: 0.5,
        fontFace: FONT, fontSize: 12, color: COLOR.slateLight, align: 'center', italic: true,
      });
    });
    s.addText(
      'Pays cibles : Burkina Faso, Côte d\'Ivoire, Sénégal, Mali, Bénin, Togo',
      { x: 0.7, y: 6.0, w: SLIDE_W - 1.4, h: 0.5, fontFace: FONT, fontSize: 16, color: COLOR.slate, align: 'center', italic: true },
    );
  }

  // --- SLIDE 14 : Modèle économique ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('Business Model SaaS', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 32, bold: true, color: COLOR.navy,
    });
    const tiers = [
      { name: 'Starter', price: '750 000 FCFA / mois', usd: '≈ 1 250 USD', features: ['5 projets actifs', '10 utilisateurs', 'Comités standards', 'Support email'], color: COLOR.blueLight, text: COLOR.navy },
      { name: 'Business', price: '2 500 000 FCFA / mois', usd: '≈ 4 200 USD', features: ['Projets illimités', '50 utilisateurs', 'Sessions live', 'Analytics avancés', 'Support prioritaire'], color: COLOR.blue, text: COLOR.white, highlight: true },
      { name: 'Enterprise', price: 'Sur mesure', usd: 'À partir de 8 000 USD', features: ['Multi-tenants', 'SSO + audit', 'IA décisionnelle', 'On-premise possible', 'CSM dédié'], color: COLOR.navy, text: COLOR.white },
    ];
    tiers.forEach((t, i) => {
      const x = 0.7 + i * 4.2;
      s.addShape(pptx.ShapeType.roundRect, {
        x, y: 1.7, w: 3.9, h: 5.3,
        fill: { color: t.color }, line: { type: 'none' }, rectRadius: 0.2,
      });
      s.addText(t.name, {
        x, y: 1.9, w: 3.9, h: 0.6,
        fontFace: FONT, fontSize: 22, bold: true, color: t.text, align: 'center',
      });
      s.addText(t.price, {
        x, y: 2.6, w: 3.9, h: 0.5,
        fontFace: FONT, fontSize: 14, bold: true, color: t.text, align: 'center',
      });
      s.addText(t.usd, {
        x, y: 3.05, w: 3.9, h: 0.4,
        fontFace: FONT, fontSize: 11, color: t.text, align: 'center', italic: true, transparency: 30,
      });
      const bullets = t.features.map((f) => ({ text: f, options: { bullet: true, color: t.text, fontSize: 12 } }));
      s.addText(bullets as any, {
        x: x + 0.3, y: 3.7, w: 3.3, h: 3.1,
        fontFace: FONT, color: t.text,
      });
    });
    s.addText('Revenus additionnels : Consulting, Formation, On-premise sur demande',
      { x: 0.7, y: 7.05, w: SLIDE_W - 1.4, h: 0.4, fontFace: FONT, fontSize: 12, color: COLOR.slateLight, align: 'center', italic: true });
  }

  // --- SLIDE 15 : Roadmap ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('Roadmap Produit', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 32, bold: true, color: COLOR.navy,
    });
    const phases = [
      { n: 'Phase 1', t: 'MVP', m: 'M1 → M3', d: ['Auth & rôles', 'CRUD projets', 'Jalons & matrice', 'Votes basiques'], current: false },
      { n: 'Phase 2', t: 'Collaboration', m: 'M4 → M6', d: ['Sessions live', 'Chat & présence', 'PV automatique', 'Notifications'], current: true },
      { n: 'Phase 3', t: 'IA', m: 'M7 → M9', d: ['Recommandations', 'Détection risques', 'Analyse historique', 'Rapports auto'], current: false },
      { n: 'Phase 4', t: 'Scale', m: 'M10 → M12', d: ['Multi-tenants', 'SSO entreprise', 'Mobile natif', 'Marketplace'], current: false },
    ];
    phases.forEach((p, i) => {
      const x = 0.4 + i * 3.2;
      const fillColor = p.current ? COLOR.blue : COLOR.bgLight;
      const textColor = p.current ? COLOR.white : COLOR.navy;
      s.addShape(pptx.ShapeType.roundRect, {
        x, y: 2.0, w: 3.0, h: 4.2,
        fill: { color: fillColor }, line: { color: COLOR.blue, width: 2 }, rectRadius: 0.15,
      });
      s.addText(p.n, {
        x, y: 2.15, w: 3.0, h: 0.45,
        fontFace: FONT, fontSize: 12, bold: true, color: p.current ? COLOR.white : COLOR.slateLight, align: 'center',
      });
      s.addText(p.t, {
        x, y: 2.55, w: 3.0, h: 0.55,
        fontFace: FONT, fontSize: 22, bold: true, color: textColor, align: 'center',
      });
      s.addText(p.m, {
        x, y: 3.1, w: 3.0, h: 0.4,
        fontFace: FONT, fontSize: 11, color: textColor, align: 'center', italic: true,
      });
      const bullets = p.d.map((d) => ({ text: d, options: { bullet: true, color: textColor, fontSize: 11 } }));
      s.addText(bullets as any, {
        x: x + 0.2, y: 3.6, w: 2.6, h: 2.4,
        fontFace: FONT,
      });
      if (p.current) {
        s.addText('✦ Nous sommes ici', {
          x, y: 6.3, w: 3.0, h: 0.4,
          fontFace: FONT, fontSize: 13, bold: true, color: COLOR.orange, align: 'center',
        });
      }
    });
  }

  // --- SLIDE 16 : Équipe ---
  {
    const s = pptx.addSlide();
    s.background = { color: COLOR.white };
    s.addText('L\'Équipe', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 32, bold: true, color: COLOR.navy,
    });
    s.addShape(pptx.ShapeType.ellipse, {
      x: 5.5, y: 1.8, w: 2.3, h: 2.3,
      fill: { color: COLOR.blue }, line: { type: 'none' },
    });
    s.addText('HL', {
      x: 5.5, y: 1.8, w: 2.3, h: 2.3,
      fontFace: FONT, fontSize: 60, bold: true, color: COLOR.white, align: 'center', valign: 'middle',
    });
    s.addText('Henri Loré', {
      x: 0.7, y: 4.3, w: SLIDE_W - 1.4, h: 0.6,
      fontFace: FONT, fontSize: 28, bold: true, color: COLOR.navy, align: 'center',
    });
    s.addText('Fondateur & CEO — Qlluscom', {
      x: 0.7, y: 4.9, w: SLIDE_W - 1.4, h: 0.5,
      fontFace: FONT, fontSize: 18, color: COLOR.blue, align: 'center',
    });
    s.addText('21+ ans d\'expérience B2B en Afrique de l\'Ouest — Télécoms, banque, grands comptes. Expert pilotage de projets stratégiques en environnement multi-comités.',
      { x: 1.5, y: 5.6, w: SLIDE_W - 3, h: 1.2, fontFace: FONT, fontSize: 14, color: COLOR.slate, align: 'center', italic: true });
  }

  // --- SLIDE 17 : Demande ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('Notre Demande', {
      x: 0.7, y: 0.5, w: SLIDE_W - 1.4, h: 0.8,
      fontFace: FONT, fontSize: 36, bold: true, color: COLOR.white,
    });
    s.addText('500 000 USD', {
      x: 0.7, y: 1.7, w: SLIDE_W - 1.4, h: 1.4,
      fontFace: FONT, fontSize: 80, bold: true, color: COLOR.white, align: 'center',
    });
    s.addText('Seed round — montant à personnaliser', {
      x: 0.7, y: 3.0, w: SLIDE_W - 1.4, h: 0.5,
      fontFace: FONT, fontSize: 14, color: COLOR.blueLight, align: 'center', italic: true,
    });
    const uses = [
      { p: '40%', l: 'Développement produit\n(IA, mobile, intégrations)' },
      { p: '35%', l: 'Go-to-market\n(commercial, marketing)' },
      { p: '25%', l: 'Recrutement\n(tech, sales, CSM)' },
    ];
    uses.forEach((u, i) => {
      const x = 0.7 + i * 4.2;
      s.addShape(pptx.ShapeType.roundRect, {
        x, y: 4.2, w: 3.9, h: 2.6,
        fill: { color: COLOR.white, transparency: 15 }, line: { type: 'none' }, rectRadius: 0.15,
      });
      s.addText(u.p, {
        x, y: 4.4, w: 3.9, h: 0.9,
        fontFace: FONT, fontSize: 36, bold: true, color: COLOR.white, align: 'center',
      });
      s.addText(u.l, {
        x: x + 0.2, y: 5.4, w: 3.5, h: 1.2,
        fontFace: FONT, fontSize: 14, color: COLOR.white, align: 'center',
      });
    });
  }

  // --- SLIDE 18 : Contact ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('Merci', {
      x: 0.7, y: 1.8, w: SLIDE_W - 1.4, h: 1.5,
      fontFace: FONT, fontSize: 96, bold: true, color: COLOR.white, align: 'center',
    });
    s.addText('TTMFlow — Pilotage intelligent du Time-To-Market', {
      x: 0.7, y: 3.5, w: SLIDE_W - 1.4, h: 0.6,
      fontFace: FONT, fontSize: 20, color: COLOR.blueLight, align: 'center', italic: true,
    });
    const contacts = [
      'Email : henri@qlluscom.com',
      'Web : www.ttmflow.com',
      'Téléphone : +226 XX XX XX XX',
    ];
    contacts.forEach((c, i) => {
      s.addText(c, {
        x: 0.7, y: 4.8 + i * 0.5, w: SLIDE_W - 1.4, h: 0.4,
        fontFace: FONT, fontSize: 16, color: COLOR.white, align: 'center',
      });
    });
  }

  // ===================== PARTIE 2 — GUIDE OWNER =====================

  // --- SLIDE 19 : Page de partie ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('Partie 2', {
      x: 0.7, y: 2.0, w: SLIDE_W - 1.4, h: 0.7,
      fontFace: FONT, fontSize: 22, color: COLOR.blueLight, align: 'center', italic: true,
    });
    s.addText('Guide Utilisateur — Espace Owner', {
      x: 0.7, y: 2.8, w: SLIDE_W - 1.4, h: 1.2,
      fontFace: FONT, fontSize: 48, bold: true, color: COLOR.white, align: 'center',
    });
    s.addText('Apprenez à créer, documenter et soumettre vos projets TTM', {
      x: 0.7, y: 4.2, w: SLIDE_W - 1.4, h: 0.6,
      fontFace: FONT, fontSize: 20, color: COLOR.white, align: 'center', italic: true,
    });
  }

  // Helper pour les slides "étape" du guide — enrichi avec actions + commentaire
  const stepSlide = (
    num: number,
    title: string,
    image: string,
    actions: string[],
    note: string,
    secondImage?: string,
  ) => {
    const s = pptx.addSlide();
    lightHeader(s, pptx, `Étape ${num} — ${title}`);
    // captures à gauche
    if (secondImage) {
      imageOrPlaceholder(s, pptx, image, { x: 0.4, y: 1.4, w: 4.0, h: 4.6 });
      imageOrPlaceholder(s, pptx, secondImage, { x: 4.5, y: 1.4, w: 3.9, h: 4.6 });
    } else {
      imageOrPlaceholder(s, pptx, image, { x: 0.4, y: 1.4, w: 8.0, h: 4.6 });
    }
    // panneau "Actions à effectuer" à droite
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.6, y: 1.4, w: 4.4, h: 4.6,
      fill: { color: COLOR.bgLight }, line: { color: COLOR.blueLight, width: 1 }, rectRadius: 0.12,
    });
    s.addText('🎯 Actions à effectuer', {
      x: 8.8, y: 1.5, w: 4.0, h: 0.4,
      fontFace: FONT, fontSize: 14, bold: true, color: COLOR.navy,
    });
    const bullets = actions.map((a) => ({
      text: a,
      options: { fontSize: 11, color: COLOR.slate, bullet: { type: 'number' }, paraSpaceAfter: 4 },
    }));
    s.addText(bullets as any, {
      x: 8.8, y: 1.95, w: 4.0, h: 4.0,
      fontFace: FONT, valign: 'top',
    });
    // bandeau commentaire en bas
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.7, y: 6.2, w: SLIDE_W - 1.4, h: 0.95,
      fill: { color: COLOR.blueLight }, line: { type: 'none' }, rectRadius: 0.1,
    });
    s.addText([
      { text: '💡 À retenir — ', options: { bold: true, color: COLOR.blue, fontSize: 13 } },
      { text: note, options: { fontSize: 12, color: COLOR.navy } },
    ], {
      x: 0.9, y: 6.25, w: SLIDE_W - 1.8, h: 0.85,
      fontFace: FONT, valign: 'middle',
    });
  };

  stepSlide(
    1,
    'Inscription',
    '10_register.png',
    [
      'Cliquer sur "S\'inscrire" depuis la page de connexion',
      'Saisir email professionnel + mot de passe (≥ 8 caractères)',
      'Renseigner prénom, nom, département, fonction',
      'Valider — un compte OWNER est créé par défaut',
    ],
    'Le rôle par défaut est OWNER. Un administrateur peut le faire évoluer (COMMITTEE_MEMBER, ADMIN, OBSERVER).',
  );

  stepSlide(
    2,
    'Connexion',
    '11_login_filled.png',
    [
      'Saisir l\'email professionnel',
      'Saisir le mot de passe',
      'Cliquer sur "Se connecter"',
      'Redirection automatique selon votre rôle',
    ],
    'La session est gérée par JWT (access + refresh). Le token est rafraîchi automatiquement, vous restez connecté.',
  );

  // SLIDE 22 : Dashboard avec annotations numérotées + actions
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Étape 3 — Dashboard Owner');
    imageOrPlaceholder(s, pptx, '02_dashboard_owner.png', { x: 0.4, y: 1.4, w: 8.0, h: 4.6 });
    const legend = [
      ['1', 'Bouton "Nouveau projet" — démarre la création'],
      ['2', 'Statistiques (total, en cours, validés, avancement)'],
      ['3', 'Vos projets récents — clic pour ouvrir le détail'],
    ];
    legend.forEach((row, i) => {
      const y = 1.55 + i * 0.6;
      s.addShape(pptx.ShapeType.ellipse, {
        x: 8.7, y, w: 0.45, h: 0.45,
        fill: { color: COLOR.red }, line: { type: 'none' },
      });
      s.addText(row[0], {
        x: 8.7, y, w: 0.45, h: 0.45,
        fontFace: FONT, fontSize: 14, bold: true, color: COLOR.white, align: 'center', valign: 'middle',
      });
      s.addText(row[1], {
        x: 9.25, y: y + 0.02, w: 3.8, h: 0.45,
        fontFace: FONT, fontSize: 11, color: COLOR.navy, valign: 'middle',
      });
    });
    // panneau "Actions" sous la légende
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.6, y: 3.5, w: 4.4, h: 2.5,
      fill: { color: COLOR.bgLight }, line: { color: COLOR.blueLight, width: 1 }, rectRadius: 0.12,
    });
    s.addText('🎯 Comment l\'utiliser', {
      x: 8.8, y: 3.6, w: 4.0, h: 0.35,
      fontFace: FONT, fontSize: 13, bold: true, color: COLOR.navy,
    });
    const dashActions = [
      'Cliquer sur un projet pour voir son détail',
      'Filtrer par statut ou comité (haut de liste)',
      'Cliquer "+ Nouveau projet" pour démarrer un TTM',
      'Cloche en haut à droite : notifications',
    ].map((a) => ({
      text: a,
      options: { fontSize: 11, color: COLOR.slate, bullet: { type: 'number' }, paraSpaceAfter: 3 },
    }));
    s.addText(dashActions as any, {
      x: 8.8, y: 4.0, w: 4.0, h: 1.95,
      fontFace: FONT, valign: 'top',
    });
    // bandeau commentaire en bas
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.7, y: 6.2, w: SLIDE_W - 1.4, h: 0.95,
      fill: { color: COLOR.blueLight }, line: { type: 'none' }, rectRadius: 0.1,
    });
    s.addText([
      { text: '💡 À retenir — ', options: { bold: true, color: COLOR.blue, fontSize: 13 } },
      { text: 'C\'est votre cockpit. Toutes les actions Owner partent d\'ici : création, suivi, soumission et notifications.', options: { fontSize: 12, color: COLOR.navy } },
    ], {
      x: 0.9, y: 6.25, w: SLIDE_W - 1.8, h: 0.85,
      fontFace: FONT, valign: 'middle',
    });
  }

  stepSlide(
    4,
    'Lancer un nouveau projet TTM',
    '13_bouton_nouveau.png',
    [
      'Depuis le dashboard, repérer le bouton "+ Nouveau projet" en haut à droite',
      'Cliquer dessus — un formulaire modale s\'ouvre',
      'Remplir le formulaire en 3 étapes (modèle, track, description)',
    ],
    'Le formulaire est court (≈ 30 secondes). Vous pourrez ajouter livrables et fichiers ensuite, dans le détail du projet.',
  );

  stepSlide(
    5,
    'Choisir le modèle',
    '14_form_modele.png',
    [
      'Sélectionner Product TTM (lancement produit / commercial)',
      'OU Infrastructure TTM (réseau, datacenter, plateformes)',
      'OU Others TTM (transverse, organisationnel)',
    ],
    'Le modèle détermine la matrice de comités : Product → MTTM + Commercial ; Infra → Technique + CAB ; Others → OTTM.',
  );

  stepSlide(
    6,
    'Choisir l\'option de track',
    '15_form_option.png',
    [
      'Full Track : 6 jalons (T-1 → T4) — projets stratégiques',
      'Fast Track : 4 jalons (T0 → T3) — évolutions',
      'Super Fast Track : 3 jalons — urgences / hotfix',
    ],
    'Choisissez selon l\'enjeu et le délai. Un projet stratégique sans Full Track perd la traçabilité d\'opportunité (T-1).',
  );

  stepSlide(
    7,
    'Décrire le projet',
    '16_form_description.png',
    [
      'Saisir un titre clair et concis (max 100 caractères)',
      'Rédiger la description : objectif, périmètre, bénéfices',
      'Min. 20 caractères — la validation est bloquée sinon',
      'Cliquer "Créer" pour finaliser',
    ],
    'La description sera lue par les membres des comités au moment du vote — soyez précis et orienté résultat.',
  );

  stepSlide(
    8,
    'Projet créé',
    '17_projet_cree.png',
    [
      'Le projet apparaît avec son jalon initial (selon le track)',
      'Statut initial : DRAFT (brouillon, modifiable)',
      'Aller dans l\'onglet "Livrables" pour documenter',
    ],
    'Tant que le projet est en DRAFT, vous pouvez tout modifier. Le statut passera à SOUMIS après envoi au comité.',
  );

  stepSlide(
    9,
    'Ajouter des livrables',
    '18_ajout_livrable.png',
    [
      'Onglet "Livrables" → bouton "+ Ajouter un livrable"',
      'Donner un nom au livrable (ex. "Étude de marché")',
      'Rédiger le contenu avec l\'éditeur TipTap (texte, tableaux, images)',
      'Sauvegarder — chaque livrable est versionné',
    ],
    'Plusieurs livrables peuvent être attachés à un même jalon. L\'historique des versions est conservé.',
    '19_editeur_tiptap.png',
  );

  stepSlide(
    10,
    'Joindre des fichiers',
    '20_upload_fichier.png',
    [
      'Sur un livrable, cliquer "📎 Joindre un fichier"',
      'Sélectionner le fichier (PDF, Excel, image…)',
      'Limite : 50 Mo par fichier',
      'Plusieurs fichiers peuvent être ajoutés au même livrable',
    ],
    'Les fichiers sont stockés sur MinIO/S3. Une miniature est générée pour les images et PDF.',
  );

  stepSlide(
    11,
    'Soumettre au comité',
    '21_bouton_soumettre.png',
    [
      'Une fois la documentation prête, cliquer sur "Soumettre"',
      'Confirmer la soumission au comité responsable du jalon',
      'Statut du projet : DRAFT → SOUMIS',
      'Une notification est envoyée à tous les membres du comité',
    ],
    'Une fois soumis, le projet n\'est plus modifiable. Pour corriger, attendre un vote INPUTS du comité.',
  );

  stepSlide(
    12,
    'Suivre l\'avancement',
    '22_statut_soumis.png',
    [
      'Onglet "Timeline" : progression visuelle des jalons',
      'Onglet "Votes" : décisions GO/NOGO/INPUTS détaillées',
      'Statut affiché en haut : SOUMIS, EN COURS, VALIDÉ…',
      'Chaque jalon montre le quorum atteint',
    ],
    'La timeline est mise à jour en temps réel à chaque vote. Aucun rafraîchissement manuel nécessaire.',
    '23_timeline_progression.png',
  );

  stepSlide(
    13,
    'Recevoir les notifications',
    '24_notifications_owner.png',
    [
      'Cloche en haut à droite — point rouge si non lu',
      'Types : vote rendu, INPUTS demandés, session planifiée',
      'Cliquer la notification pour aller au contexte',
      'Notifications également par email (selon préférences)',
    ],
    'Réagissez vite aux votes INPUTS : le projet attend votre complément avant de pouvoir être re-soumis.',
  );

  // ===================== PARTIE 3 — GUIDE COMITÉ =====================

  // --- SLIDE 33 : Page de partie ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('Partie 3', {
      x: 0.7, y: 2.0, w: SLIDE_W - 1.4, h: 0.7,
      fontFace: FONT, fontSize: 22, color: COLOR.blueLight, align: 'center', italic: true,
    });
    s.addText('Guide Utilisateur — Espace Comité', {
      x: 0.7, y: 2.8, w: SLIDE_W - 1.4, h: 1.2,
      fontFace: FONT, fontSize: 48, bold: true, color: COLOR.white, align: 'center',
    });
    s.addText('Examinez, challengez et statuez sur les projets TTM', {
      x: 0.7, y: 4.2, w: SLIDE_W - 1.4, h: 0.6,
      fontFace: FONT, fontSize: 20, color: COLOR.white, align: 'center', italic: true,
    });
  }

  stepSlide(
    1,
    'Connexion comité',
    '30_login_comite.png',
    [
      'Saisir l\'email professionnel et le mot de passe',
      'Cliquer "Se connecter"',
      'Redirection automatique vers /dashboard/committee',
    ],
    'Votre rôle COMMITTEE_MEMBER est détecté automatiquement. Vous voyez uniquement les projets soumis à VOTRE comité.',
  );

  // SLIDE 35 : Dashboard comité avec annotations numérotées + actions
  {
    const s = pptx.addSlide();
    lightHeader(s, pptx, 'Étape 2 — Dashboard Comité');
    imageOrPlaceholder(s, pptx, '31_dashboard_comite.png', { x: 0.4, y: 1.4, w: 8.0, h: 4.6 });
    const legend = [
      ['1', 'Liste des projets soumis à votre comité'],
      ['2', 'Comité responsable + jalon en cours'],
      ['3', 'Date de soumission — tri par urgence'],
    ];
    legend.forEach((row, i) => {
      const y = 1.55 + i * 0.6;
      s.addShape(pptx.ShapeType.ellipse, {
        x: 8.7, y, w: 0.45, h: 0.45,
        fill: { color: COLOR.red }, line: { type: 'none' },
      });
      s.addText(row[0], {
        x: 8.7, y, w: 0.45, h: 0.45,
        fontFace: FONT, fontSize: 14, bold: true, color: COLOR.white, align: 'center', valign: 'middle',
      });
      s.addText(row[1], {
        x: 9.25, y: y + 0.02, w: 3.8, h: 0.45,
        fontFace: FONT, fontSize: 11, color: COLOR.navy, valign: 'middle',
      });
    });
    // panneau "Comment l'utiliser"
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.6, y: 3.5, w: 4.4, h: 2.5,
      fill: { color: COLOR.bgLight }, line: { color: COLOR.blueLight, width: 1 }, rectRadius: 0.12,
    });
    s.addText('🎯 Comment l\'utiliser', {
      x: 8.8, y: 3.6, w: 4.0, h: 0.35,
      fontFace: FONT, fontSize: 13, bold: true, color: COLOR.navy,
    });
    const cActions = [
      'Cliquer "Examiner" pour ouvrir le projet',
      'Lire les livrables avant de voter',
      'Filtrer par jalon ou par modèle',
      'Voir l\'historique de vos votes passés',
    ].map((a) => ({
      text: a,
      options: { fontSize: 11, color: COLOR.slate, bullet: { type: 'number' }, paraSpaceAfter: 3 },
    }));
    s.addText(cActions as any, {
      x: 8.8, y: 4.0, w: 4.0, h: 1.95,
      fontFace: FONT, valign: 'top',
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.7, y: 6.2, w: SLIDE_W - 1.4, h: 0.95,
      fill: { color: COLOR.blueLight }, line: { type: 'none' }, rectRadius: 0.1,
    });
    s.addText([
      { text: '💡 À retenir — ', options: { bold: true, color: COLOR.blue, fontSize: 13 } },
      { text: 'Boîte de réception décisionnelle. Un projet absent ici signifie qu\'il a été soumis à un autre comité.', options: { fontSize: 12, color: COLOR.navy } },
    ], {
      x: 0.9, y: 6.25, w: SLIDE_W - 1.8, h: 0.85,
      fontFace: FONT, valign: 'middle',
    });
  }

  stepSlide(
    3,
    'Examiner un projet',
    '32_bouton_examiner.png',
    [
      'Cliquer "Examiner" sur un projet de la liste',
      'Lire la description et les livrables (onglets)',
      'Télécharger les fichiers joints au besoin',
      'Consulter l\'historique des votes des autres membres',
    ],
    'Avant de voter, lisez tous les livrables. Vous pouvez aussi commenter directement un livrable pour challenger le contenu.',
    '33_vue_livrables.png',
  );

  // helper pour les slides de vote — image gauche, panneau actions droite, bandeau coloré bas
  const voteSlide = (
    num: number,
    title: string,
    image: string,
    label: string,
    labelColor: string,
    bgColor: string,
    actions: string[],
    note: string,
  ) => {
    const s = pptx.addSlide();
    lightHeader(s, pptx, `Étape ${num} — ${title}`);
    imageOrPlaceholder(s, pptx, image, { x: 0.4, y: 1.4, w: 8.0, h: 4.6 });
    // panneau actions
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.6, y: 1.4, w: 4.4, h: 4.6,
      fill: { color: COLOR.bgLight }, line: { color: COLOR.blueLight, width: 1 }, rectRadius: 0.12,
    });
    s.addText('🎯 Actions à effectuer', {
      x: 8.8, y: 1.5, w: 4.0, h: 0.4,
      fontFace: FONT, fontSize: 14, bold: true, color: COLOR.navy,
    });
    const bullets = actions.map((a) => ({
      text: a,
      options: { fontSize: 11, color: COLOR.slate, bullet: { type: 'number' }, paraSpaceAfter: 4 },
    }));
    s.addText(bullets as any, {
      x: 8.8, y: 1.95, w: 4.0, h: 4.0,
      fontFace: FONT, valign: 'top',
    });
    // bandeau coloré bas
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.7, y: 6.2, w: SLIDE_W - 1.4, h: 0.95,
      fill: { color: bgColor }, line: { color: labelColor, width: 2 }, rectRadius: 0.1,
    });
    s.addText([
      { text: `${label} `, options: { bold: true, color: labelColor, fontSize: 16 } },
      { text: `— ${note}`, options: { fontSize: 12, color: COLOR.slate } },
    ], {
      x: 0.9, y: 6.25, w: SLIDE_W - 1.8, h: 0.85,
      fontFace: FONT, valign: 'middle',
    });
  };

  // SLIDE 37 : Vote GO
  voteSlide(
    4,
    'Voter GO',
    '34_vote_go.png',
    'GO',
    COLOR.green,
    'DCFCE7',
    [
      'Dans le panneau de vote, cliquer sur le bouton vert "GO"',
      '(Optionnel) ajouter un commentaire de validation',
      'Confirmer — votre vote est enregistré et horodaté',
      'Le quorum est mis à jour en temps réel pour tout le comité',
    ],
    'Le projet avance au jalon suivant si le quorum GO est atteint. Aucun motif obligatoire.',
  );

  // SLIDE 38 : Vote NOGO
  voteSlide(
    5,
    'Voter NOGO',
    '35_vote_nogo.png',
    'NOGO',
    COLOR.red,
    'FEE2E2',
    [
      'Cliquer sur le bouton rouge "NOGO"',
      'Saisir un motif détaillé (obligatoire — bouton désactivé sinon)',
      'Confirmer — le motif est visible par l\'Owner et le comité',
      'Le projet passe en statut BLOQUÉ',
    ],
    'Le projet est bloqué. Un motif est obligatoire et sera lu par l\'Owner. Soyez factuel et constructif.',
  );

  // SLIDE 39 : Vote INPUTS
  voteSlide(
    6,
    'Voter INPUTS',
    '36_vote_inputs.png',
    'INPUTS',
    COLOR.orange,
    'FEF3C7',
    [
      'Cliquer sur le bouton orange "INPUTS"',
      'Décrire précisément les compléments demandés à l\'Owner',
      'Confirmer — l\'Owner reçoit immédiatement une notification',
      'Le projet retourne en statut DRAFT (re-documentable)',
    ],
    'Le projet revient en documentation. Soyez clair et actionnable : « il manque X » plutôt que « pas assez détaillé ».',
  );

  stepSlide(
    7,
    'Visualiser les résultats',
    '37_resultats_votes.png',
    [
      'Onglet "Votes" du projet → comptage GO / NOGO / INPUTS',
      'Lire les commentaires de chaque membre du comité',
      'Voir le quorum atteint vs. requis',
      'Décision finale calculée automatiquement à la clôture',
    ],
    'Le quorum est défini par comité (override possible par jalon). Les résultats se mettent à jour en temps réel.',
  );

  stepSlide(
    8,
    'Session interactive',
    '38_session_rejoindre.png',
    [
      'Recevoir l\'invitation par notification (cloche + email)',
      'Cliquer "Rejoindre la session" à l\'heure prévue',
      'Participer au chat live + voir la présence des membres',
      'Voter directement dans la session synchronisée',
    ],
    'Le PV est généré automatiquement à la clôture (votes + chat horodatés). Plus besoin de CR Word manuel.',
    '39_session_live.png',
  );

  // --- SLIDE 42 : SLIDE FINALE ---
  {
    const s = pptx.addSlide();
    darkBg(s, pptx);
    s.addText('Merci d\'utiliser TTMFlow !', {
      x: 0.7, y: 2.4, w: SLIDE_W - 1.4, h: 1.2,
      fontFace: FONT, fontSize: 56, bold: true, color: COLOR.white, align: 'center',
    });
    s.addText('Une question, un retour ? Notre équipe est là pour vous accompagner.', {
      x: 0.7, y: 3.7, w: SLIDE_W - 1.4, h: 0.6,
      fontFace: FONT, fontSize: 18, color: COLOR.blueLight, align: 'center', italic: true,
    });
    const footer = [
      'Support : support@ttmflow.com',
      'Documentation : docs.ttmflow.com',
      'Communauté : community.ttmflow.com',
    ];
    footer.forEach((c, i) => {
      s.addText(c, {
        x: 0.7, y: 5.0 + i * 0.5, w: SLIDE_W - 1.4, h: 0.4,
        fontFace: FONT, fontSize: 16, color: COLOR.white, align: 'center',
      });
    });
  }

  await pptx.writeFile({ fileName: OUT });
  console.log('✅ PPTX généré:', OUT);
}

build().catch((e) => { console.error('❌', e); process.exit(1); });
