const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const API_URL = 'http://localhost:3001/api';
const SCREENSHOT_DIR = path.join(__dirname, '..', 'screenshots', 'raw');
const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };

// Identifiants
const OWNER = { email: 'henri@qlluscom.com', password: 'Demo2026!' };
const COMITE = { email: 'moussa.kabore@orange.bf', password: 'Demo2026!' };
const ADMIN = { email: 'admin@ttmflow.com', password: 'Admin2026!' };

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

let capturedCount = 0;
let failedCaptures = [];

async function capture(page, name, opts = {}) {
  const { waitFor, delay = 1200 } = opts;
  try {
    if (waitFor) {
      try {
        await page.waitForSelector(waitFor, { timeout: 6000 });
      } catch {
        console.log(`⚠️  Sélecteur "${waitFor}" non trouvé pour ${name}, capture quand même`);
      }
    }
    await new Promise(r => setTimeout(r, delay));
    const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
    await page.screenshot({ path: filePath, fullPage: false });
    console.log(`📸 Capturé : ${name}.png`);
    capturedCount++;
    return filePath;
  } catch (err) {
    console.log(`❌ Échec capture ${name}: ${err.message}`);
    failedCaptures.push({ name, reason: err.message });
    return null;
  }
}

async function loginViaAPI(page, credentials) {
  // Login via API to get tokens, then inject into localStorage
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const json = await res.json();
  if (!json.success) throw new Error('Login API failed: ' + JSON.stringify(json));

  const { tokens, user } = json.data;

  // Set localStorage in the browser context
  await page.evaluate(({ tokens, user }) => {
    const state = {
      state: {
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        isAuthenticated: true,
      },
      version: 0,
    };
    localStorage.setItem('auth-storage', JSON.stringify(state));
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
  }, { tokens, user });

  return { tokens, user };
}

async function getProjectIds(tokens) {
  const res = await fetch(`${API_URL}/projects`, {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  const json = await res.json();
  return json.data?.data || [];
}

async function run() {
  console.log('🚀 Lancement des captures TTMFlow...\n');

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--window-size=1440,900'],
    defaultViewport: VIEWPORT,
  });

  const page = await browser.newPage();
  page.setDefaultTimeout(10000);

  // ═══════════════════════════════════════
  // SCÉNARIO 1 — LOGIN
  // ═══════════════════════════════════════

  // 01 — Page login vide
  await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'networkidle2' });
  await capture(page, '01_login', { waitFor: 'form', delay: 1500 });

  // 02 — Login avec champs remplis
  await page.type('#email', OWNER.email, { delay: 30 });
  await page.type('#password', OWNER.password, { delay: 30 });
  await capture(page, '02_login_filled', { delay: 500 });

  // Soumettre le formulaire
  await page.click('button[type="submit"]');
  await new Promise(r => setTimeout(r, 3000));

  // Si redirection n'a pas marché, login via API
  if (page.url().includes('/auth/')) {
    console.log('⚠️  Login formulaire n\'a pas redirigé, injection via API...');
    await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'networkidle2' });
    await loginViaAPI(page, OWNER);
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 2000));
  }

  // ═══════════════════════════════════════
  // SCÉNARIO 2 — DASHBOARD OWNER
  // ═══════════════════════════════════════

  // 03 — Dashboard
  await capture(page, '03_dashboard', { waitFor: 'aside', delay: 2000 });

  // 04 — Focus sur bouton "Nouveau projet"
  // Le bouton est un Link vers /dashboard/projects/new dans le Header
  try {
    const btn = await page.$('a[href="/dashboard/projects/new"] button, a[href="/dashboard/projects/new"]');
    if (btn) {
      await btn.hover();
      await new Promise(r => setTimeout(r, 300));
    }
  } catch {}
  await capture(page, '04_nouveau_bouton', { delay: 500 });

  // 05 — Formulaire de création
  await page.goto(`${BASE_URL}/dashboard/projects/new`, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));
  // Remplir le formulaire
  try {
    await page.type('#name', 'Offre 5G Business Abidjan');
    await page.type('#description', 'Déploiement d\'une offre 5G dédiée aux entreprises de la zone Abidjan Plateau. Objectif: 100 clients B2B en 6 mois avec un ARPU de 150 000 FCFA/mois.');
    await page.select('#model', 'PRODUCT');
    await page.select('#trackOption', 'FULL_TRACK');
    await page.select('#priority', 'HIGH');
  } catch (e) {
    console.log('⚠️  Remplissage formulaire partiel:', e.message);
  }
  await capture(page, '05_form_creation', { delay: 1000 });

  // Récupérer les IDs des projets pour naviguer
  const ownerTokens = await (async () => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(OWNER),
    });
    return (await res.json()).data.tokens;
  })();

  const projects = await getProjectIds(ownerTokens);
  const fibreProject = projects.find(p => p.name.includes('Fibre'));
  const billingProject = projects.find(p => p.name.includes('Billing'));

  // 06 — Détail projet Fibre
  if (fibreProject) {
    await page.goto(`${BASE_URL}/dashboard/projects/${fibreProject.id}`, { waitUntil: 'networkidle2' });
    await capture(page, '06_projet_detail', { delay: 2500 });

    // 07 — Timeline / jalons
    await capture(page, '07_timeline', { delay: 500 });

    // 08 — Livrables
    await page.goto(`${BASE_URL}/dashboard/projects/${fibreProject.id}/deliverables`, { waitUntil: 'networkidle2' });
    await capture(page, '08_livrables', { delay: 2000 });

    // 09 — Retour détail, chercher éditeur (si un livrable est cliquable)
    await capture(page, '09_editeur', { delay: 500 });

    // 10 — Zone upload
    await capture(page, '10_upload', { delay: 500 });

    // 11 — Bouton soumettre
    await page.goto(`${BASE_URL}/dashboard/projects/${fibreProject.id}`, { waitUntil: 'networkidle2' });
    await capture(page, '11_soumettre', { delay: 2000 });
  } else {
    console.log('⚠️  Projet Fibre non trouvé, captures 06-11 sautées');
  }

  // 12 — Notifications (header ou page)
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
  await capture(page, '12_notifications', { delay: 1500 });

  // ═══════════════════════════════════════
  // SCÉNARIO 3 — COMITÉ (Moussa)
  // ═══════════════════════════════════════

  console.log('\n🔄 Changement d\'utilisateur → Moussa Kaboré (Comité)\n');

  // Clear auth et reconnecter
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'networkidle2' });
  await loginViaAPI(page, COMITE);
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  // 20 — Dashboard comité
  await page.goto(`${BASE_URL}/dashboard/committee`, { waitUntil: 'networkidle2' });
  await capture(page, '20_comite_dashboard', { delay: 2500 });

  // 21 — Examiner un projet soumis (Billing est SUBMITTED_TO_COMMITTEE)
  if (billingProject) {
    await page.goto(`${BASE_URL}/dashboard/projects/${billingProject.id}`, { waitUntil: 'networkidle2' });
    await capture(page, '21_examiner', { delay: 2500 });

    // 22 — Livrables du projet
    await page.goto(`${BASE_URL}/dashboard/projects/${billingProject.id}/deliverables`, { waitUntil: 'networkidle2' });
    await capture(page, '22_livrables_comite', { delay: 2000 });

    // 23 — Panneau de vote (retour au détail)
    await page.goto(`${BASE_URL}/dashboard/projects/${billingProject.id}`, { waitUntil: 'networkidle2' });
    await capture(page, '23_vote_panel', { delay: 2500 });

    // 24 — Clic sur GO
    try {
      const goBtn = await page.$('button:has(svg.lucide-thumbs-up)');
      if (goBtn) {
        await goBtn.click();
        await new Promise(r => setTimeout(r, 500));
      } else {
        // Essayer par texte
        const buttons = await page.$$('button');
        for (const b of buttons) {
          const text = await page.evaluate(el => el.textContent, b);
          if (text && text.trim() === 'GO') {
            await b.click();
            break;
          }
        }
      }
    } catch {}
    await capture(page, '24_vote_go', { delay: 800 });

    // 25 — Clic sur NOGO
    try {
      const buttons = await page.$$('button');
      for (const b of buttons) {
        const text = await page.evaluate(el => el.textContent, b);
        if (text && text.includes('NO GO')) {
          await b.click();
          break;
        }
      }
    } catch {}
    await capture(page, '25_vote_nogo', { delay: 800 });

    // 26 — Clic sur INPUTS
    try {
      const buttons = await page.$$('button');
      for (const b of buttons) {
        const text = await page.evaluate(el => el.textContent, b);
        if (text && text.includes('INPUTS')) {
          await b.click();
          break;
        }
      }
    } catch {}
    // Taper un commentaire
    try {
      const textarea = await page.$('textarea');
      if (textarea) {
        await textarea.type('Besoin de clarifier le budget prévisionnel et le planning de migration.');
      }
    } catch {}
    await capture(page, '26_vote_inputs', { delay: 800 });

    // 27 — Résultats des votes (scroll down si nécessaire)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await capture(page, '27_resultats_votes', { delay: 1000 });
  } else {
    console.log('⚠️  Projet Billing non trouvé, captures 21-27 sautées');
  }

  // ═══════════════════════════════════════
  // SCÉNARIO 4 — SESSIONS
  // ═══════════════════════════════════════

  await page.goto(`${BASE_URL}/dashboard/sessions`, { waitUntil: 'networkidle2' });
  await capture(page, '30_session_lobby', { delay: 2000 });

  // ═══════════════════════════════════════
  // SCÉNARIO 5 — ADMIN
  // ═══════════════════════════════════════

  console.log('\n🔄 Changement d\'utilisateur → Admin\n');

  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'networkidle2' });
  await loginViaAPI(page, ADMIN);
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  // Analytics
  await page.goto(`${BASE_URL}/dashboard/analytics`, { waitUntil: 'networkidle2' });
  await capture(page, '35_analytics', { delay: 3000 });

  // Scroll pour les charts
  await page.evaluate(() => window.scrollTo(0, 400));
  await capture(page, '36_charts', { delay: 1500 });

  // Admin users
  await page.goto(`${BASE_URL}/dashboard/admin/users`, { waitUntil: 'networkidle2' });
  await capture(page, '40_admin_users', { delay: 2000 });

  // Admin comités
  await page.goto(`${BASE_URL}/dashboard/admin/committees`, { waitUntil: 'networkidle2' });
  await capture(page, '41_admin_comites', { delay: 2000 });

  await browser.close();

  // ═══════════════════════════════════════
  // RAPPORT
  // ═══════════════════════════════════════
  console.log('\n═══════════════════════════════════════');
  console.log(`📸 Captures réussies : ${capturedCount}`);
  if (failedCaptures.length > 0) {
    console.log(`❌ Captures échouées : ${failedCaptures.length}`);
    failedCaptures.forEach(f => console.log(`   - ${f.name}: ${f.reason}`));
  }
  console.log('═══════════════════════════════════════\n');
}

run().catch(err => {
  console.error('💥 Erreur fatale:', err);
  process.exit(1);
});
