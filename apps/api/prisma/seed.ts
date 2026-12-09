import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Matrice de gouvernance (dupliquée localement pour éviter dépendance workspace)
type ModelType = 'PRODUCT' | 'INFRASTRUCTURE' | 'OTHERS';
type TrackType = 'FULL_TRACK' | 'FAST_TRACK' | 'SUPER_FAST_TRACK';
type MilestoneType = 'T_MINUS_1' | 'T0' | 'T1' | 'T2' | 'T3' | 'T3C' | 'T4';
type CommitteeTypeCode = 'MTTM' | 'COMMERCIAL' | 'TECHNIQUE' | 'PROJET_CAB' | 'OTTM';

const TRACK_MILESTONES: Record<TrackType, MilestoneType[]> = {
  FULL_TRACK:       ['T_MINUS_1', 'T0', 'T1', 'T2', 'T3', 'T4'],
  FAST_TRACK:       ['T_MINUS_1', 'T0', 'T3', 'T4'],
  SUPER_FAST_TRACK: ['T0', 'T3', 'T4'],
};

const GOVERNANCE_MATRIX: Record<ModelType, Partial<Record<MilestoneType, CommitteeTypeCode>>> = {
  PRODUCT: {
    T_MINUS_1: 'COMMERCIAL', T0: 'MTTM', T1: 'PROJET_CAB',
    T2: 'PROJET_CAB', T3: 'COMMERCIAL', T4: 'MTTM',
  },
  INFRASTRUCTURE: {
    T_MINUS_1: 'TECHNIQUE', T0: 'MTTM', T1: 'PROJET_CAB',
    T2: 'PROJET_CAB', T3: 'TECHNIQUE', T4: 'MTTM',
  },
  OTHERS: {
    T_MINUS_1: 'OTTM', T0: 'MTTM', T1: 'PROJET_CAB',
    T2: 'PROJET_CAB', T3: 'OTTM', T4: 'MTTM',
  },
};

async function upsertUser(opts: {
  email: string; password: string; firstName: string; lastName: string;
  department: string; function?: string; role: 'OWNER' | 'COMMITTEE_MEMBER' | 'ADMIN' | 'OBSERVER';
}) {
  const passwordHash = await bcrypt.hash(opts.password, 12);
  return prisma.user.upsert({
    where: { email: opts.email },
    update: {
      firstName: opts.firstName, lastName: opts.lastName, fullName: `${opts.firstName} ${opts.lastName}`,
      department: opts.department, function: opts.function, role: opts.role, passwordHash,
    },
    create: {
      email: opts.email, passwordHash,
      firstName: opts.firstName, lastName: opts.lastName, fullName: `${opts.firstName} ${opts.lastName}`,
      department: opts.department, function: opts.function, role: opts.role,
    },
  });
}

async function linkCommittee(userId: string, type: CommitteeTypeCode) {
  const c = await prisma.committee.findUnique({ where: { type: type as any } });
  if (!c) return;
  await prisma.committeeMember.upsert({
    where: { userId_committeeId: { userId, committeeId: c.id } },
    update: {},
    create: { userId, committeeId: c.id },
  });
}

async function createDemoProject(opts: {
  ownerId: string;
  name: string;
  description: string;
  model: ModelType;
  trackOption: TrackType;
  currentMilestone: MilestoneType;
  status: any;
  progress: number;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}) {
  // Supprimer si projet de démo existe déjà (idempotent)
  await prisma.project.deleteMany({ where: { name: opts.name } });

  const milestones = TRACK_MILESTONES[opts.trackOption];
  const currentIndex = milestones.indexOf(opts.currentMilestone);

  const project = await prisma.project.create({
    data: {
      name: opts.name,
      description: opts.description,
      model: opts.model,
      trackOption: opts.trackOption,
      currentMilestone: opts.currentMilestone,
      status: opts.status,
      progress: opts.progress,
      priority: opts.priority ?? 'MEDIUM',
      ownerId: opts.ownerId,
      milestones: {
        create: milestones.map((code, idx) => ({
          code,
          order: idx + 1,
          isRequired: true,
          committeeType: GOVERNANCE_MATRIX[opts.model][code]!,
          status:
            idx < currentIndex ? 'VALIDATED' :
            idx === currentIndex ? opts.status :
            'DRAFT',
          decision: idx < currentIndex ? 'GO' : null,
          startedAt: idx <= currentIndex ? new Date() : null,
          completedAt: idx < currentIndex ? new Date() : null,
        })),
      },
    },
    include: { milestones: true },
  });

  return project;
}

async function main() {
  console.log('🌱 Initialisation des données TTMFlow (jeu de démo enrichi)...');

  // ===== Comités (idempotent) =====
  const committees = [
    { name: 'Comité MTTM', type: 'MTTM', description: 'Comité de Management Time-To-Market — valide T0 et T4 pour tous les projets' },
    { name: 'Comité Commercial', type: 'COMMERCIAL', description: 'Valide T-1 et T3 pour les projets PRODUCT' },
    { name: 'Comité Technique', type: 'TECHNIQUE', description: 'Valide T-1 et T3 pour les projets INFRASTRUCTURE' },
    { name: 'Comité Projet / CAB', type: 'PROJET_CAB', description: 'Valide T1 et T2 pour tous les projets' },
    { name: 'Comité OTTM', type: 'OTTM', description: 'Valide T-1 et T3 pour les projets OTHERS' },
  ];
  for (const c of committees) {
    await prisma.committee.upsert({ where: { type: c.type as any }, update: {}, create: c as any });
  }
  console.log('✅ Comités OK');

  // ===== Utilisateurs =====
  const henri = await upsertUser({
    email: 'henri@qlluscom.com', password: 'Demo2026!',
    firstName: 'Henri', lastName: 'Loré',
    department: 'Direction Générale', function: 'CEO Qlluscom', role: 'OWNER',
  });
  const aminata = await upsertUser({
    email: 'aminata@orange.bf', password: 'Demo2026!',
    firstName: 'Aminata', lastName: 'Traoré',
    department: 'Direction Marketing', function: 'Chef de Projet', role: 'OWNER',
  });
  const moussa = await upsertUser({
    email: 'moussa.kabore@orange.bf', password: 'Demo2026!',
    firstName: 'Moussa', lastName: 'Kaboré',
    department: 'DSI', function: 'Directeur Technique', role: 'COMMITTEE_MEMBER',
  });
  const fatou = await upsertUser({
    email: 'fatou.diallo@orange.bf', password: 'Demo2026!',
    firstName: 'Fatou', lastName: 'Diallo',
    department: 'Direction Commerciale', function: 'Directrice Commerciale', role: 'COMMITTEE_MEMBER',
  });
  const ibrahim = await upsertUser({
    email: 'ibrahim.sawadogo@orange.bf', password: 'Demo2026!',
    firstName: 'Ibrahim', lastName: 'Sawadogo',
    department: 'DSI', function: 'DSI', role: 'COMMITTEE_MEMBER',
  });
  const carine = await upsertUser({
    email: 'carine.ouedraogo@orange.bf', password: 'Demo2026!',
    firstName: 'Carine', lastName: 'Ouédraogo',
    department: 'Supply Chain', function: 'DG SCM', role: 'COMMITTEE_MEMBER',
  });
  const admin = await upsertUser({
    email: 'admin@ttmflow.com', password: 'Admin2026!',
    firstName: 'Super', lastName: 'Admin',
    department: 'Direction', function: 'Administrateur système', role: 'ADMIN',
  });
  console.log('✅ Utilisateurs OK');

  // ===== Affectations comités =====
  await linkCommittee(moussa.id, 'TECHNIQUE');
  await linkCommittee(moussa.id, 'MTTM');
  await linkCommittee(fatou.id, 'COMMERCIAL');
  await linkCommittee(fatou.id, 'MTTM');
  await linkCommittee(ibrahim.id, 'TECHNIQUE');
  await linkCommittee(ibrahim.id, 'PROJET_CAB');
  await linkCommittee(carine.id, 'MTTM');
  console.log('✅ Affectations comités OK');

  // ===== Projets démo =====
  const fibre = await createDemoProject({
    ownerId: henri.id,
    name: 'Offre Fibre Entreprise Ouagadougou',
    description: 'Lancement d\'une offre fibre optique dédiée aux PME et grandes entreprises de Ouagadougou. Cible: 200 entreprises sur 12 mois. Marges attendues: 35%.',
    model: 'PRODUCT', trackOption: 'FULL_TRACK', currentMilestone: 'T1',
    status: 'VALIDATED', progress: 40, priority: 'HIGH',
  });

  const billing = await createDemoProject({
    ownerId: henri.id,
    name: 'Upgrade Plateforme Billing v3',
    description: 'Migration de la plateforme de facturation vers la version 3 avec support multi-tenants, nouvelles règles de pricing et conformité UEMOA.',
    model: 'INFRASTRUCTURE', trackOption: 'FAST_TRACK', currentMilestone: 'T0',
    status: 'SUBMITTED_TO_COMMITTEE', progress: 25, priority: 'CRITICAL',
  });

  const partenariat = await createDemoProject({
    ownerId: henri.id,
    name: 'Partenariat Orange Money × Coris Bank',
    description: 'Mise en place d\'un partenariat stratégique entre Orange Money et Coris Bank pour les transferts cross-border et le crédit instantané UEMOA.',
    model: 'OTHERS', trackOption: 'SUPER_FAST_TRACK', currentMilestone: 'T3',
    status: 'IN_SESSION', progress: 66, priority: 'HIGH',
  });

  const forfait = await createDemoProject({
    ownerId: aminata.id,
    name: 'Forfait Data Jeunes Burkina',
    description: 'Offre data ciblée 18-25 ans avec abonnements sociaux inclus, gaming et plateformes éducatives. Lancement national prévu Q3.',
    model: 'PRODUCT', trackOption: 'SUPER_FAST_TRACK', currentMilestone: 'T0',
    status: 'AWAITING_DOCUMENTATION', progress: 33, priority: 'MEDIUM',
  });
  console.log('✅ Projets démo créés');

  // ===== Livrables =====
  const fibreT0 = fibre.milestones.find((m) => m.code === 'T0')!;
  const fibreTm1 = fibre.milestones.find((m) => m.code === 'T_MINUS_1')!;
  await prisma.deliverable.createMany({
    data: [
      {
        projectId: fibre.id, milestoneId: fibreTm1.id,
        title: 'Business Case — Offre Fibre Entreprise',
        contentHtml: '<h2>Business Case</h2><p>Marché adressable: 1 200 PME identifiées sur Ouagadougou.</p><p>ROI à 24 mois estimé: 38%. Investissement initial: 850M FCFA.</p>',
        version: 2, isSubmitted: true,
      },
      {
        projectId: fibre.id, milestoneId: fibreT0.id,
        title: 'Étude de marché — Concurrence Burkina',
        contentHtml: '<h2>Étude de marché</h2><p>Analyse concurrentielle: 4 acteurs majeurs (Free, Onatel, Telmob, Yas).</p><p>Différenciation: SLA 99,9%, support B2B 24/7, tarifs dégressifs.</p>',
        version: 1, isSubmitted: true,
      },
      {
        projectId: fibre.id, milestoneId: fibreT0.id,
        title: 'Plan de déploiement réseau',
        contentHtml: '<h2>Plan de déploiement</h2><p>Phase 1 (M1-M3): Zone industrielle Kossodo.</p><p>Phase 2 (M4-M6): Centre-ville et Ouaga 2000.</p>',
        version: 1, isSubmitted: true,
      },
    ],
  });

  const billingT0 = billing.milestones.find((m) => m.code === 'T0')!;
  await prisma.deliverable.createMany({
    data: [
      {
        projectId: billing.id, milestoneId: billingT0.id,
        title: 'Architecture cible Billing v3',
        contentHtml: '<h2>Architecture</h2><p>Microservices Node.js, Postgres + Kafka. Migration progressive zero-downtime.</p>',
        version: 1, isSubmitted: true,
      },
      {
        projectId: billing.id, milestoneId: billingT0.id,
        title: 'Plan de migration des données',
        contentHtml: '<h2>Migration</h2><p>Stratégie dual-write puis bascule lecture. Fenêtre maintenance: 4h.</p>',
        version: 1, isSubmitted: true,
      },
    ],
  });
  console.log('✅ Livrables OK');

  // ===== Votes =====
  await prisma.vote.create({ data: { milestoneId: fibreTm1.id, userId: fatou.id, decision: 'GO', comment: 'Marché solide, business case convaincant.' } });
  await prisma.vote.create({ data: { milestoneId: fibreTm1.id, userId: moussa.id, decision: 'GO', comment: 'Faisabilité technique validée.' } });
  await prisma.vote.create({ data: { milestoneId: fibreTm1.id, userId: carine.id, decision: 'GO', comment: 'Capacité supply OK.' } });

  await prisma.vote.create({ data: { milestoneId: fibreT0.id, userId: fatou.id, decision: 'GO', comment: 'Lancement validé côté commercial.' } });
  await prisma.vote.create({ data: { milestoneId: fibreT0.id, userId: moussa.id, decision: 'GO', comment: 'Architecture réseau OK.' } });
  await prisma.vote.create({ data: { milestoneId: fibreT0.id, userId: carine.id, decision: 'GO', comment: 'Stocks équipements sécurisés.' } });
  await prisma.vote.create({ data: { milestoneId: fibreT0.id, userId: ibrahim.id, decision: 'INPUTS', comment: 'Préciser le ROI à 24 mois et la stratégie de churn.' } });

  const billingTm1 = billing.milestones.find((m) => m.code === 'T_MINUS_1')!;
  await prisma.vote.create({ data: { milestoneId: billingTm1.id, userId: moussa.id, decision: 'GO', comment: 'Migration nécessaire et bien cadrée.' } });
  await prisma.vote.create({ data: { milestoneId: billingTm1.id, userId: ibrahim.id, decision: 'GO', comment: 'Architecture cible solide.' } });
  await prisma.vote.create({ data: { milestoneId: billingTm1.id, userId: carine.id, decision: 'NOGO', comment: 'Impact réseau insuffisamment évalué — re-soumettre avec plan de capacité.' } });
  console.log('✅ Votes OK');

  // ===== Risques =====
  await prisma.risk.createMany({
    data: [
      {
        projectId: fibre.id,
        description: 'Retard livraison équipements fibre (fournisseur Huawei BF)',
        probability: 'HIGH', impact: 'HIGH', status: 'OPEN',
        mitigation: 'Activer fournisseur de secours (ZTE) — contrat-cadre signé.',
      },
      {
        projectId: fibre.id,
        description: 'Concurrence Free Burkina lance offre fibre concurrente',
        probability: 'MEDIUM', impact: 'CRITICAL', status: 'OPEN',
        mitigation: 'Accélérer go-to-market et verrouiller 50 contrats early-adopters.',
      },
    ],
  });
  console.log('✅ Risques OK');

  // ===== Sessions =====
  const past = new Date(); past.setDate(past.getDate() - 7);
  const future = new Date(); future.setDate(future.getDate() + 3); future.setHours(10, 0, 0, 0);

  await prisma.session.create({
    data: {
      title: 'Comité MTTM — Jalon T0 — Offre Fibre Entreprise Ouagadougou',
      projectId: fibre.id, milestoneId: fibreT0.id,
      scheduledAt: past, startedAt: past,
      endedAt: new Date(past.getTime() + 45 * 60 * 1000),
      durationMin: 45,
      participants: {
        create: [
          { userId: henri.id, isPresenter: true, joinedAt: past },
          { userId: fatou.id, joinedAt: past },
          { userId: moussa.id, joinedAt: past },
          { userId: carine.id, joinedAt: past },
        ],
      },
    },
  });

  await prisma.session.create({
    data: {
      title: 'Comité MTTM — Jalon T0 — Upgrade Plateforme Billing v3',
      projectId: billing.id, milestoneId: billingT0.id,
      scheduledAt: future, durationMin: 60,
    },
  });
  console.log('✅ Sessions OK');

  // ===== Notifications =====
  const notifs = [
    { userId: moussa.id, type: 'NEW_PROJECT_SUBMITTED', title: 'Nouveau projet à examiner', content: 'Upgrade Plateforme Billing v3 attend votre vote.' },
    { userId: moussa.id, type: 'SESSION_SCHEDULED', title: 'Session planifiée', content: 'Session T0 Billing v3 dans 3 jours.' },
    { userId: fatou.id, type: 'VOTE_REQUIRED', title: 'Vote requis', content: 'Forfait Data Jeunes attend des compléments.' },
    { userId: ibrahim.id, type: 'INPUTS_REQUESTED', title: 'Compléments demandés', content: 'Henri Loré a fourni les compléments demandés sur l\'Offre Fibre.' },
    { userId: carine.id, type: 'WEEKLY_SUMMARY', title: 'Résumé hebdomadaire', content: '4 projets actifs, 2 décisions cette semaine.' },
  ];
  for (const n of notifs) {
    await prisma.notification.create({ data: n as any });
  }
  console.log('✅ Notifications OK');

  console.log('\n🎉 Seed démo terminé.');
  console.log('\n=== COMPTES ===');
  console.log('Owner   : henri@qlluscom.com           / Demo2026!');
  console.log('Owner   : aminata@orange.bf            / Demo2026!');
  console.log('Comité  : moussa.kabore@orange.bf      / Demo2026!  (TECHNIQUE + MTTM)');
  console.log('Comité  : fatou.diallo@orange.bf       / Demo2026!  (COMMERCIAL + MTTM)');
  console.log('Comité  : ibrahim.sawadogo@orange.bf   / Demo2026!  (TECHNIQUE + PROJET_CAB)');
  console.log('Comité  : carine.ouedraogo@orange.bf   / Demo2026!  (MTTM)');
  console.log('Admin   : admin@ttmflow.com            / Admin2026!');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
