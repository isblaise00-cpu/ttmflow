/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Captures Puppeteer pour la présentation TTMFlow.
 * Exécution: npm run capture (depuis docs/)
 *
 * Pré-requis: l'app doit tourner (web sur :3000, api sur :3001).
 * Pour chaque écran qui échoue, un placeholder gris est généré à la place.
 */
import puppeteer, { Browser, Page } from 'puppeteer';
import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

const OUT_DIR = path.resolve(__dirname, 'screenshots');
const WEB_URL = 'http://localhost:3000';

const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };

const ACCOUNTS = {
  henri:    { email: 'henri@qlluscom.com',          password: 'Demo2026!' },
  aminata:  { email: 'aminata@orange.bf',           password: 'Demo2026!' },
  moussa:   { email: 'moussa.kabore@orange.bf',     password: 'Demo2026!' },
  fatou:    { email: 'fatou.diallo@orange.bf',      password: 'Demo2026!' },
  carine:   { email: 'carine.ouedraogo@orange.bf',  password: 'Demo2026!' },
  admin:    { email: 'admin@ttmflow.com',           password: 'Admin2026!' },
};

// ----- helpers -----
async function snap(page: Page, name: string) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, name);
  await page.screenshot({ path: file as any, type: 'png' });
  console.log(`📸 ${name}`);
}

async function placeholder(name: string, label: string) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, name);
  const w = VIEWPORT.width, h = VIEWPORT.height;
  const svg = Buffer.from(`
    <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#E5E7EB"/>
      <rect x="40" y="40" width="${w - 80}" height="${h - 80}" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="2" stroke-dasharray="12,6"/>
      <text x="50%" y="48%" font-family="Arial, sans-serif" font-size="36" fill="#6B7280" text-anchor="middle" font-weight="bold">Capture à venir</text>
      <text x="50%" y="56%" font-family="Arial, sans-serif" font-size="22" fill="#6B7280" text-anchor="middle">${label}</text>
    </svg>`);
  await sharp(svg).png().toFile(file);
  console.log(`📷 [placeholder] ${name}`);
}

async function tryStep(name: string, label: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e: any) {
    console.warn(`⚠️  ${name} : ${e?.message || e} → placeholder`);
    await placeholder(name, label);
  }
}

async function login(page: Page, email: string, password: string) {
  await page.goto(`${WEB_URL}/auth/login`, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.waitForSelector('input#email', { timeout: 10000 });
  // Vider et taper
  await page.click('input#email', { clickCount: 3 });
  await page.type('input#email', email);
  await page.click('input#password', { clickCount: 3 });
  await page.type('input#password', password);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForFunction(() => !location.pathname.startsWith('/auth/login'), { timeout: 15000 })
    .catch(() => null);
  await new Promise((r) => setTimeout(r, 800));
}

async function logout(page: Page) {
  await page.evaluate(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  });
}

async function gotoAndWait(page: Page, url: string, waitMs = 1000) {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise((r) => setTimeout(r, waitMs));
}

async function findProjectIdByName(page: Page, name: string): Promise<string | null> {
  return await page.evaluate(async (projectName) => {
    const token = localStorage.getItem('accessToken');
    if (!token) return null;
    const res = await fetch('http://localhost:3001/api/projects', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const list = json?.data?.data ?? json?.data ?? [];
    const found = list.find((p: any) => p.name === projectName);
    return found?.id ?? null;
  }, name);
}

// ----- main -----
(async () => {
  console.log('🚀 Capture Puppeteer — TTMFlow');
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let browser: Browser | null = null;
  try {
    browser = await puppeteer.launch({
      headless: true,
      defaultViewport: VIEWPORT,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);

    // ============ 01_login.png — page de connexion vide ============
    await tryStep('01_login.png', 'Page de connexion', async () => {
      await gotoAndWait(page, `${WEB_URL}/auth/login`, 800);
      await snap(page, '01_login.png');
    });

    // ============ 11_login_filled — login pré-rempli ============
    await tryStep('11_login_filled.png', 'Connexion (identifiants pré-remplis)', async () => {
      await gotoAndWait(page, `${WEB_URL}/auth/login`, 500);
      await page.type('input#email', 'henri@qlluscom.com');
      await page.type('input#password', 'Demo2026!');
      await new Promise((r) => setTimeout(r, 300));
      await snap(page, '11_login_filled.png');
    });

    // ============ 10_register — page d'inscription ============
    await tryStep('10_register.png', 'Page d\'inscription remplie', async () => {
      await gotoAndWait(page, `${WEB_URL}/auth/register`, 500);
      await page.type('input#firstName', 'Henri');
      await page.type('input#lastName', 'Loré');
      await page.type('input#email', 'henri@qlluscom.com');
      await page.type('input#password', 'Demo2026!');
      await page.type('input#department', 'Direction Générale');
      const fnInput = await page.$('input#function');
      if (fnInput) await fnInput.type('CEO Qlluscom');
      await new Promise((r) => setTimeout(r, 400));
      await snap(page, '10_register.png');
    });

    // ============ Login Henri (Owner) — captures Owner ============
    await login(page, ACCOUNTS.henri.email, ACCOUNTS.henri.password);

    // 02_dashboard_owner
    await tryStep('02_dashboard_owner.png', 'Dashboard Owner', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard`, 1500);
      await snap(page, '02_dashboard_owner.png');
    });

    // 13_bouton_nouveau (même que dashboard, on isole le bouton via crop si possible)
    await tryStep('13_bouton_nouveau.png', 'Bouton nouveau projet', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard`, 1200);
      await snap(page, '13_bouton_nouveau.png');
    });

    // 12_dashboard_vide — placeholder (on n'a pas d'utilisateur sans projet)
    await placeholder('12_dashboard_vide.png', 'Dashboard Owner sans projet (état vide)');

    // 03_creation_ttm — page de création remplie (Offre 5G Business)
    await tryStep('03_creation_ttm.png', 'Création TTM remplie', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/new`, 1000);
      await page.type('input#name', 'Offre 5G Business');
      await page.type(
        'textarea#description',
        'Lancement d\'une offre 5G dédiée aux entreprises avec slicing réseau et SLA premium. Cible: grandes entreprises de Ouagadougou et Bobo-Dioulasso.',
      );
      await new Promise((r) => setTimeout(r, 400));
      await snap(page, '03_creation_ttm.png');
    });

    // 14_form_modele
    await tryStep('14_form_modele.png', 'Sélection du modèle TTM', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/new`, 800);
      await page.evaluate(() => {
        const sel = document.querySelector('#model') as HTMLSelectElement | null;
        if (sel) sel.focus();
      });
      await new Promise((r) => setTimeout(r, 300));
      await snap(page, '14_form_modele.png');
    });

    // 15_form_option (track)
    await tryStep('15_form_option.png', 'Sélection de l\'option de track', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/new`, 800);
      await page.evaluate(() => {
        const sel = document.querySelector('#trackOption') as HTMLSelectElement | null;
        if (sel) sel.focus();
      });
      await new Promise((r) => setTimeout(r, 300));
      await snap(page, '15_form_option.png');
    });

    // 16_form_description
    await tryStep('16_form_description.png', 'Champ description rempli', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/new`, 800);
      await page.type('input#name', 'Offre 5G Business');
      await page.type(
        'textarea#description',
        'Lancement d\'une offre 5G dédiée aux entreprises avec slicing réseau et SLA premium. Cible: grandes entreprises de Ouagadougou et Bobo-Dioulasso.',
      );
      await page.focus('textarea#description');
      await new Promise((r) => setTimeout(r, 300));
      await snap(page, '16_form_description.png');
    });

    // 04_detail_projet + 17_projet_cree (même page)
    const fibreId = await findProjectIdByName(page, 'Offre Fibre Entreprise Ouagadougou');
    await tryStep('04_detail_projet.png', 'Détail projet Fibre', async () => {
      if (!fibreId) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${fibreId}`, 1500);
      await snap(page, '04_detail_projet.png');
    });
    await tryStep('17_projet_cree.png', 'Projet créé (détail)', async () => {
      if (!fibreId) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${fibreId}`, 1200);
      await snap(page, '17_projet_cree.png');
    });

    // 23_timeline_progression — même page (timeline)
    await tryStep('23_timeline_progression.png', 'Timeline des jalons', async () => {
      if (!fibreId) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${fibreId}`, 1200);
      await snap(page, '23_timeline_progression.png');
    });

    // 18_ajout_livrable + 19_editeur_tiptap + 20_upload_fichier — onglet livrables
    await tryStep('18_ajout_livrable.png', 'Ajout d\'un livrable', async () => {
      if (!fibreId) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${fibreId}/deliverables`, 1500);
      await snap(page, '18_ajout_livrable.png');
    });
    await tryStep('19_editeur_tiptap.png', 'Éditeur riche TipTap', async () => {
      if (!fibreId) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${fibreId}/deliverables`, 1500);
      await snap(page, '19_editeur_tiptap.png');
    });
    await tryStep('20_upload_fichier.png', 'Interface d\'upload de fichier', async () => {
      if (!fibreId) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${fibreId}/deliverables`, 1500);
      await snap(page, '20_upload_fichier.png');
    });

    // 21_bouton_soumettre — projet AWAITING_DOCUMENTATION (Forfait Data Jeunes)
    // (mais c'est le projet d'Aminata, donc on doit se reconnecter en Aminata)
    await tryStep('21_bouton_soumettre.png', 'Bouton "Soumettre au comité"', async () => {
      await logout(page);
      await login(page, ACCOUNTS.aminata.email, ACCOUNTS.aminata.password);
      const id = await findProjectIdByName(page, 'Forfait Data Jeunes Burkina');
      if (!id) throw new Error('projet Forfait introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${id}`, 1500);
      await snap(page, '21_bouton_soumettre.png');
    });

    // 22_statut_soumis — projet SUBMITTED_TO_COMMITTEE (Billing)
    await tryStep('22_statut_soumis.png', 'Projet soumis au comité', async () => {
      await logout(page);
      await login(page, ACCOUNTS.henri.email, ACCOUNTS.henri.password);
      const id = await findProjectIdByName(page, 'Upgrade Plateforme Billing v3');
      if (!id) throw new Error('projet Billing introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${id}`, 1500);
      await snap(page, '22_statut_soumis.png');
    });

    // 24_notifications_owner — placeholder car pas de page notifications dédiée Owner visible
    await placeholder('24_notifications_owner.png', 'Zone notifications du Owner');

    // 08_dashboard_direction — analytics
    await tryStep('08_dashboard_direction.png', 'Dashboard analytics', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/analytics`, 2000);
      await snap(page, '08_dashboard_direction.png');
    });

    // ============ Login Moussa (Comité) — captures comité ============
    await logout(page);
    await login(page, ACCOUNTS.moussa.email, ACCOUNTS.moussa.password);

    // 30_login_comite — capture la page login pré-remplie comité
    await tryStep('30_login_comite.png', 'Login membre comité', async () => {
      await logout(page);
      await gotoAndWait(page, `${WEB_URL}/auth/login`, 500);
      await page.type('input#email', ACCOUNTS.moussa.email);
      await page.type('input#password', ACCOUNTS.moussa.password);
      await new Promise((r) => setTimeout(r, 300));
      await snap(page, '30_login_comite.png');
      // Maintenant on se connecte vraiment pour la suite
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 20000 }).catch(() => null),
        page.click('button[type="submit"]'),
      ]);
      await new Promise((r) => setTimeout(r, 1000));
    });

    // 05_espace_comite + 31_dashboard_comite (même page)
    await tryStep('05_espace_comite.png', 'Espace comité', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/committee`, 1500);
      await snap(page, '05_espace_comite.png');
    });
    await tryStep('31_dashboard_comite.png', 'Dashboard comité', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/committee`, 1500);
      await snap(page, '31_dashboard_comite.png');
    });

    // 32_bouton_examiner — sur le projet Billing soumis
    const billingId = await findProjectIdByName(page, 'Upgrade Plateforme Billing v3');
    await tryStep('32_bouton_examiner.png', 'Bouton "Examiner"', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/committee`, 1500);
      await snap(page, '32_bouton_examiner.png');
    });

    // 06_vote_panel + 33_vue_livrables + 34/35/36 — page détail projet en tant que comité
    await tryStep('06_vote_panel.png', 'Panneau de vote GO/NOGO/INPUTS', async () => {
      if (!billingId) throw new Error('projet Billing introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${billingId}`, 1800);
      await snap(page, '06_vote_panel.png');
    });
    await tryStep('33_vue_livrables.png', 'Livrables vus par le comité', async () => {
      if (!billingId) throw new Error('projet Billing introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${billingId}/deliverables`, 1800);
      await snap(page, '33_vue_livrables.png');
    });
    await tryStep('34_vote_go.png', 'Bouton GO mis en avant', async () => {
      if (!billingId) throw new Error('projet Billing introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${billingId}`, 1500);
      await snap(page, '34_vote_go.png');
    });
    await tryStep('35_vote_nogo.png', 'Bouton NOGO + champ commentaire', async () => {
      if (!billingId) throw new Error('projet Billing introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${billingId}`, 1500);
      await snap(page, '35_vote_nogo.png');
    });
    await tryStep('36_vote_inputs.png', 'Bouton INPUTS', async () => {
      if (!billingId) throw new Error('projet Billing introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${billingId}`, 1500);
      await snap(page, '36_vote_inputs.png');
    });

    // 37_resultats_votes — page projet Fibre (avec votes existants)
    await tryStep('37_resultats_votes.png', 'Résultats des votes', async () => {
      const id = await findProjectIdByName(page, 'Offre Fibre Entreprise Ouagadougou');
      if (!id) throw new Error('projet Fibre introuvable');
      await gotoAndWait(page, `${WEB_URL}/dashboard/projects/${id}`, 1500);
      await snap(page, '37_resultats_votes.png');
    });

    // ============ Sessions ============
    await tryStep('38_session_rejoindre.png', 'Bouton rejoindre la session', async () => {
      await gotoAndWait(page, `${WEB_URL}/dashboard/sessions`, 1500);
      await snap(page, '38_session_rejoindre.png');
    });
    // 07_session_teams + 39_session_live — placeholders (UI live non garantie)
    await placeholder('07_session_teams.png', 'Session interactive style Teams');
    await placeholder('39_session_live.png', 'Session en cours (chat, vote temps réel)');

    console.log('\n✅ Captures terminées.');
  } finally {
    if (browser) await browser.close();
  }
})().catch((e) => { console.error('❌', e); process.exit(1); });
