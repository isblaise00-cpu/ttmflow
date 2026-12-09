const PptxGenJS = require('pptxgenjs');
const path = require('path');
const fs = require('fs');

const ANNOTATED_DIR = path.join(__dirname, '..', 'screenshots', 'annotated');
const OUTPUT_PATH = path.join(__dirname, '..', 'presentation', 'TTMFlow_Presentation.pptx');

const COLORS = { primary: '1B3A5C', secondary: '2E75B6', accent: '3B82F6', white: 'FFFFFF', light: 'F1F5F9', red: 'DC2626', green: '16A34A', orange: 'EA580C' };

function imageExists(name) {
  return fs.existsSync(path.join(ANNOTATED_DIR, `${name}.png`));
}

function addImageOrPlaceholder(slide, name, opts) {
  const imgPath = path.join(ANNOTATED_DIR, `${name}.png`);
  if (fs.existsSync(imgPath)) {
    slide.addImage({ path: imgPath, ...opts });
  } else {
    slide.addShape('rect', { x: opts.x, y: opts.y, w: opts.w, h: opts.h, fill: { color: 'E2E8F0' }, line: { color: '94A3B8', dashType: 'dash' } });
    slide.addText(`Capture à venir — ${name}`, { x: opts.x, y: opts.y, w: opts.w, h: opts.h, align: 'center', valign: 'middle', fontSize: 14, color: '64748B', fontFace: 'Arial' });
  }
}

function titleSlide(pptx, title, subtitle) {
  const s = pptx.addSlide();
  s.background = { fill: COLORS.primary };
  s.addShape('rect', { x: 0, y: 0, w: '100%', h: '100%', fill: { type: 'solid', color: COLORS.primary } });
  // Gradient overlay
  s.addShape('rect', { x: 5, y: 0, w: 5, h: '100%', fill: { color: COLORS.secondary }, transparency: 60 });
  s.addText('TTMFlow', { x: 0.8, y: 1.5, w: 8.4, fontSize: 48, bold: true, color: COLORS.white, fontFace: 'Arial' });
  s.addText(title, { x: 0.8, y: 2.5, w: 8.4, fontSize: 20, color: COLORS.white, fontFace: 'Arial', transparency: 20 });
  if (subtitle) s.addText(subtitle, { x: 0.8, y: 3.2, w: 8.4, fontSize: 14, color: COLORS.white, fontFace: 'Arial', transparency: 50 });
  s.addText('Qlluscom Import Export — 2026', { x: 0.8, y: 4.8, w: 8.4, fontSize: 11, color: COLORS.white, fontFace: 'Arial', transparency: 60 });
  return s;
}

function sectionTitle(pptx, title, subtitle) {
  const s = pptx.addSlide();
  s.background = { fill: COLORS.secondary };
  s.addText(title, { x: 0.8, y: 2, w: 8.4, fontSize: 36, bold: true, color: COLORS.white, fontFace: 'Arial' });
  if (subtitle) s.addText(subtitle, { x: 0.8, y: 3, w: 8.4, fontSize: 16, color: COLORS.white, fontFace: 'Arial', transparency: 30 });
  return s;
}

function contentSlide(pptx, title, bullets) {
  const s = pptx.addSlide();
  s.addText(title, { x: 0.6, y: 0.3, w: 8.8, fontSize: 24, bold: true, color: COLORS.primary, fontFace: 'Arial' });
  s.addShape('rect', { x: 0.6, y: 0.75, w: 1.5, h: 0.04, fill: { color: COLORS.accent } });
  const textRows = bullets.map(b => ({ text: b, options: { fontSize: 14, color: '334155', fontFace: 'Arial', bullet: { code: '25CF', color: COLORS.secondary }, paraSpaceAfter: 8, lineSpacingMultiple: 1.3 } }));
  s.addText(textRows, { x: 0.8, y: 1.1, w: 8.4, h: 4.2 });
  return s;
}

function screenshotSlide(pptx, title, imageName, legends) {
  const s = pptx.addSlide();
  s.addText(title, { x: 0.5, y: 0.2, w: 9, fontSize: 20, bold: true, color: COLORS.primary, fontFace: 'Arial' });
  s.addShape('rect', { x: 0.5, y: 0.6, w: 1.2, h: 0.03, fill: { color: COLORS.accent } });
  addImageOrPlaceholder(s, imageName, { x: 0.5, y: 0.8, w: 9, h: 4 });
  if (legends) {
    s.addText(legends, { x: 0.5, y: 4.95, w: 9, fontSize: 11, color: '475569', fontFace: 'Arial', lineSpacingMultiple: 1.4 });
  }
  return s;
}

async function run() {
  console.log('📊 Génération du PowerPoint TTMFlow...\n');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'TTMFlow — Qlluscom';
  pptx.subject = 'Présentation investisseur + Guide utilisateur';
  pptx.title = 'TTMFlow — Pilotage Intelligent du Time-To-Market';

  // ═══════════════════════════════════════
  // PARTIE 1 — INVESTISSEURS
  // ═══════════════════════════════════════

  // 1. Titre
  titleSlide(pptx, 'Plateforme Intelligente de Pilotage du Time-To-Market', 'Présentation Investisseurs — Mai 2026');

  // 2. Agenda
  contentSlide(pptx, 'Agenda', [
    'Partie 1 — Le problème et notre solution',
    'Partie 2 — Démonstration produit (captures annotées)',
    'Partie 3 — Marché, Business Model & Roadmap',
  ]);

  // 3. Le Problème
  contentSlide(pptx, 'Le Problème', [
    'Fragmentation des outils : Excel, emails, WhatsApp — aucune traçabilité des décisions TTM',
    'Absence de gouvernance structurée : les jalons sont validés « au fil de l\'eau » sans quorum ni vote formel',
    'Pas d\'outil adapté au contexte africain : Jira/Asana ne couvrent pas le workflow TTM télécom/banque',
  ]);

  // 4. La Solution
  contentSlide(pptx, 'La Solution — TTMFlow', [
    'Gouvernance automatique : matrice jalons × comités avec routage intelligent',
    'Workflow complet Owner → Documentation → Comité → Vote GO/NOGO/INPUTS → Jalon suivant',
    'Sessions TTM Live : visioconférence intégrée, chat, PV automatique',
    'IA embarquée : suggestions de livrables, analyse de risques, résumé automatique',
  ]);

  // 5. Comment ça marche
  {
    const s = pptx.addSlide();
    s.addText('Comment ça marche', { x: 0.6, y: 0.3, w: 8.8, fontSize: 24, bold: true, color: COLORS.primary, fontFace: 'Arial' });
    s.addShape('rect', { x: 0.6, y: 0.75, w: 1.5, h: 0.04, fill: { color: COLORS.accent } });
    const steps = ['Owner\ncrée le projet', 'Modèle &\nTrack', 'Documentation\ndes livrables', 'Soumission\nau comité', 'Vote\nGO/NOGO', 'Jalon\nsuivant', 'T4\nLancement !'];
    steps.forEach((step, i) => {
      const x = 0.4 + i * 1.35;
      s.addShape('rect', { x, y: 2, w: 1.1, h: 1.1, fill: { color: i === 6 ? COLORS.green : COLORS.secondary }, rectRadius: 0.1 });
      s.addText(step, { x, y: 2, w: 1.1, h: 1.1, align: 'center', valign: 'middle', fontSize: 10, bold: true, color: COLORS.white, fontFace: 'Arial' });
      if (i < steps.length - 1) {
        s.addText('→', { x: x + 1.1, y: 2.3, w: 0.25, h: 0.5, fontSize: 18, color: COLORS.secondary, fontFace: 'Arial', align: 'center' });
      }
    });
  }

  // 6-11. Captures produit
  screenshotSlide(pptx, 'Dashboard — Vue d\'ensemble', '03_dashboard', '① Sidebar de navigation ② Cartes statistiques ③ Projets récents');
  screenshotSlide(pptx, 'Création d\'un projet TTM', '05_form_creation', '① Nom du projet ② Description ③ Modèle & Track ④ Jalons générés automatiquement');
  screenshotSlide(pptx, 'Détail projet — Suivi des jalons', '06_projet_detail', '① Statut et priorité ② Barre d\'avancement ③ Timeline des jalons');
  screenshotSlide(pptx, 'Espace Comité — Vote GO/NOGO/INPUTS', '23_vote_panel', '① Vote GO ② Vote NO GO ③ Vote INPUTS — avec commentaire justificatif');
  screenshotSlide(pptx, 'Sessions TTM', '30_session_lobby', 'Sessions de comité planifiées et en cours');
  screenshotSlide(pptx, 'Analytics & KPI', '35_analytics', '① KPI globaux ② Graphiques de répartition et progression');

  // 12. Comparatif
  {
    const s = pptx.addSlide();
    s.addText('Comparatif — TTMFlow vs. alternatives', { x: 0.6, y: 0.3, w: 8.8, fontSize: 22, bold: true, color: COLORS.primary, fontFace: 'Arial' });
    const rows = [
      [{ text: 'Fonctionnalité', options: { bold: true, fill: { color: COLORS.primary }, color: COLORS.white } }, { text: 'TTMFlow', options: { bold: true, fill: { color: COLORS.primary }, color: COLORS.white } }, { text: 'Jira', options: { bold: true, fill: { color: COLORS.primary }, color: COLORS.white } }, { text: 'Asana', options: { bold: true, fill: { color: COLORS.primary }, color: COLORS.white } }, { text: 'MS Project', options: { bold: true, fill: { color: COLORS.primary }, color: COLORS.white } }],
      ['Workflow TTM natif', '✅', '❌', '❌', '❌'],
      ['Matrice de gouvernance', '✅', '❌', '❌', '❌'],
      ['Vote GO/NOGO/INPUTS', '✅', '❌', '❌', '❌'],
      ['Sessions live intégrées', '✅', '❌', '❌', '❌'],
      ['Contexte Afrique (FCFA, UEMOA)', '✅', '❌', '❌', '❌'],
      ['Gestion de projet générique', '✅', '✅', '✅', '✅'],
      ['Prix adapté PME Afrique', '✅', '❌', '⚠️', '❌'],
    ];
    s.addTable(rows, { x: 0.5, y: 1.0, w: 9, fontSize: 11, fontFace: 'Arial', border: { pt: 0.5, color: 'CBD5E1' }, colW: [2.5, 1.5, 1.5, 1.5, 2] });
  }

  // 13. Marché
  contentSlide(pptx, 'Marché adressable', [
    'Télécoms Afrique de l\'Ouest : 15 opérateurs, ~$2B capex annuel, besoin critique de TTM',
    'Banques & FinTech : 200+ établissements UEMOA, transformation digitale accélérée',
    'Grandes entreprises : industries, mines, énergie — projets complexes multi-parties',
    'TAM : $180M — SAM : $45M — SOM initial : $2.5M (3 ans)',
  ]);

  // 14. Business Model
  contentSlide(pptx, 'Business Model — SaaS', [
    'Starter : 50 000 FCFA/mois — 5 utilisateurs, 3 projets, workflow de base',
    'Business : 200 000 FCFA/mois — 25 utilisateurs, projets illimités, sessions live, analytics',
    'Enterprise : sur devis — SSO, API, intégrations SI, support dédié, déploiement on-premise',
    'Services : formation, accompagnement déploiement, personnalisation workflow',
  ]);

  // 15. Roadmap
  contentSlide(pptx, 'Roadmap Produit — 12 mois', [
    'Phase 1 (T0-T3) : MVP complet — workflow, vote, livrables, sessions ✅',
    'Phase 2 (T3-T6) : IA (résumé auto, scoring risques), intégration Teams/Zoom',
    'Phase 3 (T6-T9) : Module financier (budget TTM, ROI), API publique',
    'Phase 4 (T9-T12) : Multi-tenant, marketplace de templates, app mobile',
  ]);

  // 16. Équipe
  contentSlide(pptx, 'L\'Équipe', [
    'Henri Loré — CEO & Fondateur : 21+ ans d\'expérience B2B télécoms & IT en Afrique de l\'Ouest',
    'Expertise unique : connaissance terrain des processus TTM chez les opérateurs (Orange, Moov, Telecel)',
    'Vision : démocratiser la gouvernance projet dans les entreprises africaines',
    'Recrutement en cours : CTO, Lead Designer, Business Developer Afrique',
  ]);

  // 17. Financement
  contentSlide(pptx, 'Demande de financement', [
    'Seed Round : 150 000 000 FCFA (~€230K)',
    'Utilisation : 40% Développement produit — 30% Commercial & Marketing — 20% Opérations — 10% Juridique',
    'Objectifs 18 mois : 15 clients payants, 500 utilisateurs actifs, break-even opérationnel',
    'Valorisation pré-money : 750 000 000 FCFA (~€1.15M)',
  ]);

  // 18. Merci
  {
    const s = pptx.addSlide();
    s.background = { fill: COLORS.primary };
    s.addText('Merci', { x: 0, y: 1.5, w: '100%', fontSize: 48, bold: true, color: COLORS.white, fontFace: 'Arial', align: 'center' });
    s.addText('Henri Loré — henri@qlluscom.com\nwww.ttmflow.com', { x: 0, y: 3, w: '100%', fontSize: 16, color: COLORS.white, fontFace: 'Arial', align: 'center', transparency: 30 });
  }

  // ═══════════════════════════════════════
  // PARTIE 2 — GUIDE OWNER
  // ═══════════════════════════════════════

  sectionTitle(pptx, 'Guide Owner', 'Créez, documentez et soumettez vos projets TTM');

  const ownerSteps = [
    { img: '01_login', title: 'Étape 1 — Accéder à TTMFlow', legends: 'Ouvrez votre navigateur et accédez à l\'URL de votre instance TTMFlow.' },
    { img: '02_login_filled', title: 'Étape 2 — Se connecter', legends: '① Saisissez votre email ② Saisissez votre mot de passe ③ Cliquez "Se connecter"' },
    { img: '03_dashboard', title: 'Étape 3 — Tableau de bord', legends: '① Sidebar de navigation ② Statistiques globales ③ Vos projets récents' },
    { img: '04_nouveau_bouton', title: 'Étape 4 — Créer un nouveau projet', legends: '① Cliquez sur le bouton "Nouveau projet" en haut à droite du header' },
    { img: '05_form_creation', title: 'Étape 5 — Remplir le formulaire', legends: '① Nom du projet ② Description détaillée ③ Choisissez Modèle & Track ④ Vérifiez les jalons générés' },
    { img: '06_projet_detail', title: 'Étape 6 — Vue détaillée du projet', legends: '① Statut et priorité du projet ② Barre de progression globale' },
    { img: '07_timeline', title: 'Étape 7 — Timeline des jalons', legends: '① Visualisez la progression de votre projet à travers les jalons T-1 → T4' },
    { img: '08_livrables', title: 'Étape 8 — Gérer les livrables', legends: '① Liste de tous les livrables requis pour le jalon en cours' },
    { img: '09_editeur', title: 'Étape 9 — Rédiger un livrable', legends: 'Utilisez l\'éditeur riche pour rédiger le contenu de chaque livrable' },
    { img: '10_upload', title: 'Étape 10 — Joindre des fichiers', legends: 'Glissez-déposez vos fichiers ou cliquez pour sélectionner (max 50 MB)' },
    { img: '11_soumettre', title: 'Étape 11 — Soumettre au comité', legends: '① Cliquez "Soumettre au comité" quand tous les livrables sont prêts' },
    { img: '12_notifications', title: 'Étape 12 — Suivre les notifications', legends: 'Recevez les retours du comité : GO, NO GO ou INPUTS (demandes complémentaires)' },
    { img: '27_resultats_votes', title: 'Étape 13 — Consulter les résultats', legends: 'Visualisez les votes, le quorum atteint et la décision finale du comité' },
  ];

  ownerSteps.forEach(step => screenshotSlide(pptx, step.title, step.img, step.legends));

  // ═══════════════════════════════════════
  // PARTIE 3 — GUIDE COMITÉ
  // ═══════════════════════════════════════

  sectionTitle(pptx, 'Guide Comité', 'Examinez les projets et votez GO / NO GO / INPUTS');

  const comiteSteps = [
    { img: '20_comite_dashboard', title: 'Étape 1 — Espace Comité', legends: '① Liste des projets soumis à votre comité, en attente de décision' },
    { img: '21_examiner', title: 'Étape 2 — Examiner un projet', legends: '① Consultez les détails complets du projet soumis' },
    { img: '22_livrables_comite', title: 'Étape 3 — Consulter les livrables', legends: 'Lisez chaque livrable soumis par le Owner pour ce jalon' },
    { img: '23_vote_panel', title: 'Étape 4 — Panneau de vote', legends: '① GO — Approuver ② NO GO — Refuser ③ INPUTS — Demander des compléments' },
    { img: '24_vote_go', title: 'Étape 5 — Voter GO', legends: '① Sélectionnez GO pour approuver le passage au jalon suivant' },
    { img: '25_vote_nogo', title: 'Étape 6 — Voter NO GO', legends: 'Sélectionnez NO GO et justifiez votre refus dans le commentaire' },
    { img: '26_vote_inputs', title: 'Étape 7 — Voter INPUTS', legends: '① Sélectionnez INPUTS ② Détaillez les informations complémentaires nécessaires' },
    { img: '27_resultats_votes', title: 'Étape 8 — Résultats des votes', legends: 'Suivez le quorum, les votes en cours et la décision finale' },
    { img: '30_session_lobby', title: 'Étape 9 — Sessions TTM Live', legends: 'Participez aux sessions de comité en direct pour débattre des projets' },
  ];

  comiteSteps.forEach(step => screenshotSlide(pptx, step.title, step.img, step.legends));

  // Sauvegarder
  await pptx.writeFile({ fileName: OUTPUT_PATH });
  console.log(`\n✅ PowerPoint généré : ${OUTPUT_PATH}`);
  console.log(`📊 Total slides : ${pptx.slides.length}`);
}

run().catch(err => {
  console.error('💥 Erreur:', err);
  process.exit(1);
});
