import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Initialisation des données TTMFlow...');

  // Créer les comités
  const committees = [
    { name: 'Comité MTTM', type: 'MTTM' as const, description: 'Comité de Management Time-To-Market — valide T0 et T4 pour tous les projets' },
    { name: 'Comité Commercial', type: 'COMMERCIAL' as const, description: 'Valide T-1 et T3 pour les projets PRODUCT' },
    { name: 'Comité Technique', type: 'TECHNIQUE' as const, description: 'Valide T-1 et T3 pour les projets INFRASTRUCTURE' },
    { name: 'Comité Projet / CAB', type: 'PROJET_CAB' as const, description: 'Valide T1 et T2 pour tous les projets' },
    { name: 'Comité OTTM', type: 'OTTM' as const, description: 'Valide T-1 et T3 pour les projets OTHERS' },
  ];

  for (const committee of committees) {
    await prisma.committee.upsert({
      where: { type: committee.type },
      update: {},
      create: committee,
    });
  }
  console.log('✅ Comités créés');

  // Créer l'administrateur
  const adminHash = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ttmflow.com' },
    update: {},
    create: {
      email: 'admin@ttmflow.com',
      passwordHash: adminHash,
      firstName: 'Super',
      lastName: 'Admin',
      fullName: 'Super Admin',
      department: 'Direction',
      function: 'Administrateur système',
      role: 'ADMIN',
    },
  });
  console.log(`✅ Admin créé: ${admin.email}`);

  // Créer des membres de comités
  const members = [
    { email: 'mttm1@ttmflow.com', firstName: 'Pierre', lastName: 'Martin', department: 'Direction Générale', committee: 'MTTM' },
    { email: 'mttm2@ttmflow.com', firstName: 'Sophie', lastName: 'Bernard', department: 'Direction Générale', committee: 'MTTM' },
    { email: 'commercial1@ttmflow.com', firstName: 'Marc', lastName: 'Dubois', department: 'Direction Commerciale', committee: 'COMMERCIAL' },
    { email: 'commercial2@ttmflow.com', firstName: 'Julie', lastName: 'Petit', department: 'Direction Commerciale', committee: 'COMMERCIAL' },
    { email: 'technique1@ttmflow.com', firstName: 'Thomas', lastName: 'Leroy', department: 'DSI', committee: 'TECHNIQUE' },
    { email: 'cab1@ttmflow.com', firstName: 'Claire', lastName: 'Moreau', department: 'PMO', committee: 'PROJET_CAB' },
    { email: 'ottm1@ttmflow.com', firstName: 'David', lastName: 'Simon', department: 'Direction Opérations', committee: 'OTTM' },
  ];

  for (const m of members) {
    const hash = await bcrypt.hash('Member123!', 12);
    const user = await prisma.user.upsert({
      where: { email: m.email },
      update: {},
      create: {
        email: m.email,
        passwordHash: hash,
        firstName: m.firstName,
        lastName: m.lastName,
        fullName: `${m.firstName} ${m.lastName}`,
        department: m.department,
        role: 'COMMITTEE_MEMBER',
      },
    });

    const committee = await prisma.committee.findUnique({ where: { type: m.committee as any } });
    if (committee) {
      await prisma.committeeMember.upsert({
        where: { userId_committeeId: { userId: user.id, committeeId: committee.id } },
        update: {},
        create: { userId: user.id, committeeId: committee.id },
      });
    }
  }
  console.log('✅ Membres de comités créés');

  // Créer un porteur de projet de démonstration
  const ownerHash = await bcrypt.hash('Owner123!', 12);
  const owner = await prisma.user.upsert({
    where: { email: 'owner@ttmflow.com' },
    update: {},
    create: {
      email: 'owner@ttmflow.com',
      passwordHash: ownerHash,
      firstName: 'Alice',
      lastName: 'Dupont',
      fullName: 'Alice Dupont',
      department: 'Direction Digitale',
      function: 'Chef de projet senior',
      role: 'OWNER',
    },
  });
  console.log(`✅ Owner de démo créé: ${owner.email}`);

  console.log('\n🎉 Données initiales créées avec succès!');
  console.log('\nComptes de test:');
  console.log('  Admin:   admin@ttmflow.com      / Admin123!');
  console.log('  Owner:   owner@ttmflow.com      / Owner123!');
  console.log('  MTTM:    mttm1@ttmflow.com      / Member123!');
  console.log('  Comité:  commercial1@ttmflow.com / Member123!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
