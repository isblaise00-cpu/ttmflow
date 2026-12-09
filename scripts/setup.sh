#!/bin/bash
# =============================================================================
# setup.sh — Installation initiale sur un VPS Ubuntu (à lancer UNE seule fois)
# Usage : sudo bash scripts/setup.sh
# =============================================================================
set -e

APP_DIR="/var/www/ttmflow"
APP_USER="ttmflow"
NODE_VERSION="22"

echo "======================================"
echo " TTMFlow — Setup VPS Ubuntu"
echo "======================================"

# --- 1. Paquets système -------------------------------------------------------
echo "[1/8] Mise à jour du système..."
apt-get update -y && apt-get upgrade -y
apt-get install -y curl git nginx certbot python3-certbot-nginx ufw

# --- 2. Node.js via nvm (installé pour l'utilisateur courant) ----------------
echo "[2/8] Installation de Node.js $NODE_VERSION..."
curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
apt-get install -y nodejs
npm install -g pnpm pm2

# --- 3. PostgreSQL ------------------------------------------------------------
echo "[3/8] Installation de PostgreSQL..."
apt-get install -y postgresql postgresql-contrib
systemctl enable postgresql && systemctl start postgresql

# Créer l'utilisateur et la base de données
sudo -u postgres psql <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'ttmflow') THEN
    CREATE USER ttmflow WITH PASSWORD 'ttmflow_password';
  END IF;
END \$\$;
CREATE DATABASE ttmflow_db OWNER ttmflow;
GRANT ALL PRIVILEGES ON DATABASE ttmflow_db TO ttmflow;
SQL
echo "  → PostgreSQL : base 'ttmflow_db' créée (user: ttmflow)"

# --- 4. Redis -----------------------------------------------------------------
echo "[4/8] Installation de Redis..."
apt-get install -y redis-server
systemctl enable redis-server && systemctl start redis-server
echo "  → Redis démarré sur le port 6379"

# --- 5. MinIO -----------------------------------------------------------------
echo "[5/8] Installation de MinIO..."
mkdir -p /opt/minio/data
wget -q https://dl.min.io/server/minio/release/linux-amd64/minio -O /usr/local/bin/minio
chmod +x /usr/local/bin/minio

# Créer le service systemd pour MinIO
cat > /etc/systemd/system/minio.service <<EOF
[Unit]
Description=MinIO Object Storage
After=network.target

[Service]
User=root
Environment=MINIO_ROOT_USER=minioadmin
Environment=MINIO_ROOT_PASSWORD=minioadmin
ExecStart=/usr/local/bin/minio server /opt/minio/data --console-address ":9001"
Restart=always

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable minio && systemctl start minio
echo "  → MinIO démarré (API: 9000, Console: 9001)"

# --- 6. Répertoire de l'application ------------------------------------------
echo "[6/8] Création du répertoire applicatif..."
mkdir -p $APP_DIR
# Si pas encore cloné, cloner ici :
# git clone https://github.com/TON_USER/ttmflow.git $APP_DIR
echo "  → Dossier : $APP_DIR"
echo "  ⚠ N'oublie pas de créer $APP_DIR/apps/api/.env (voir .env.example)"

# --- 7. Firewall --------------------------------------------------------------
echo "[7/8] Configuration du firewall..."
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
echo "  → UFW activé (SSH + HTTP/HTTPS autorisés)"

# --- 8. PM2 au démarrage ------------------------------------------------------
echo "[8/8] Configuration de PM2 au démarrage..."
pm2 startup systemd -u root --hp /root | tail -1 | bash || true

echo ""
echo "======================================"
echo " ✅ Setup terminé !"
echo "======================================"
echo ""
echo "Prochaines étapes :"
echo "  1. Cloner le repo dans $APP_DIR"
echo "  2. Créer $APP_DIR/apps/api/.env (voir .env.example)"
echo "  3. Configurer Nginx : sudo nano /etc/nginx/sites-available/ttmflow"
echo "  4. Lancer le déploiement : bash $APP_DIR/scripts/deploy.sh"
echo ""
