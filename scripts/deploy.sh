#!/bin/bash
# =============================================================================
# deploy.sh — Déploiement/mise à jour de TTMFlow
# Usage : bash scripts/deploy.sh
# À lancer depuis la racine du repo sur le VPS
# =============================================================================
set -e

APP_DIR="/var/www/ttmflow"

echo "======================================"
echo " TTMFlow — Déploiement"
echo "======================================"

# --- 1. Récupérer le dernier code --------------------------------------------
echo "[1/6] Pull du code..."
git pull origin main

# --- 2. Installer les dépendances --------------------------------------------
echo "[2/6] Installation des dépendances..."
pnpm install --no-frozen-lockfile

# --- 3. Générer le client Prisma + migrations --------------------------------
echo "[3/6] Prisma : génération + migrations..."
cd apps/api
npx prisma generate
npx prisma migrate deploy
cd ../..

# --- 4. Build de l'API -------------------------------------------------------
echo "[4/6] Build API (NestJS)..."
cd apps/api
npm run build
cd ../..

# --- 5. Build du frontend ----------------------------------------------------
echo "[5/6] Build Frontend (Next.js)..."
# Les variables NEXT_PUBLIC_* doivent être dans l'environnement au moment du build
export $(grep -v '^#' apps/api/.env | grep 'NEXT_PUBLIC' | xargs)
cd apps/web
npm run build
cd ../..

# --- 6. Redémarrer via PM2 ---------------------------------------------------
echo "[6/6] Redémarrage des serveurs..."
pm2 reload ecosystem.config.js --env production || pm2 start ecosystem.config.js --env production
pm2 save

echo ""
echo "======================================"
echo " ✅ Déploiement terminé !"
echo "======================================"
pm2 status
