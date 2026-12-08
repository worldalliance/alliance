#!/usr/bin/env bash
#
# One-time setup of thursday's host, run as ec2-user once Terraform has
# created it, its parameters are in SSM and its four DNS names resolve to its
# EIP. Rerunning it is safe. docs/deploying.md has the whole sequence.
#
#   bash provision.sh

set -euo pipefail

NAMES=(thurs.thealliance.org thurs.worldalliance.org)
ADMIN_NAMES=(admin.thurs.thealliance.org admin.thurs.worldalliance.org)

# contrib holds the extensions the migrations create: uuid-ossp, citext, pg_trgm.
sudo dnf install -y unzip nginx certbot postgresql17-server postgresql17 postgresql17-contrib jq

# PostgreSQL listens on localhost only, by default, and asks every TCP client
# for a password.
# The data directory is postgres's alone, so ec2-user checks it through sudo.
if ! sudo test -f /var/lib/pgsql/data/PG_VERSION; then
  sudo postgresql-setup --initdb
fi
sudo sed -i -E 's/^(host\s+all\s+all\s+(127\.0\.0\.1\/32|::1\/128)\s+)\S+$/\1scram-sha-256/' \
  /var/lib/pgsql/data/pg_hba.conf
sudo systemctl enable --now postgresql
sudo systemctl reload postgresql
# The host's role reads its parameters only by path.
DB_PASSWORD=$(aws ssm get-parameters-by-path --region us-west-2 --with-decryption \
  --path /alliance/thursday/server/ --output json \
  | jq -er '.Parameters[] | select(.Name == "/alliance/thursday/server/DB_PASSWORD") | .Value')
# Superuser: the seed loader sets session_replication_role, and nothing else
# lives in this cluster.
sudo -u postgres psql -X -v ON_ERROR_STOP=1 -v password="$DB_PASSWORD" <<'SQL'
SELECT 'CREATE ROLE alliance LOGIN SUPERUSER'
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'alliance')\gexec
ALTER ROLE alliance PASSWORD :'password';
SQL

# The deploy expects nvm's node, for pm2.
if [ ! -s "$HOME/.nvm/nvm.sh" ]; then
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
fi
# shellcheck source=/dev/null
. "$HOME/.nvm/nvm.sh"
nvm install 22

# The frontend's server-side render calls the API on thursday's public names;
# over loopback it skips the login (deploy/thursday/access-map.conf).
for name in "${NAMES[@]}" "${ADMIN_NAMES[@]}"; do
  grep -qE "^127\.0\.0\.1\s+$name$" /etc/hosts || echo "127.0.0.1 $name" | sudo tee -a /etc/hosts > /dev/null
done

# The deploy refuses to render a vhost before its certificate exists, and the
# vhost that answers the ACME challenge comes with that deploy, so a stand-in
# answers it for the first certificates.
sudo mkdir -p /var/www/certbot
sudo tee /etc/nginx/conf.d/alliance-bootstrap.conf > /dev/null <<'NGINX'
server {
    listen 80 default_server;
    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; }
}
NGINX
sudo rm -f /etc/nginx/conf.d/default.conf
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/certbot --non-interactive --agree-tos \
  --register-unsafely-without-email --cert-name "${NAMES[0]}" --expand \
  "${NAMES[@]/#/-d }"
sudo certbot certonly --webroot -w /var/www/certbot --non-interactive --agree-tos \
  --register-unsafely-without-email --cert-name "${ADMIN_NAMES[0]}" --expand \
  "${ADMIN_NAMES[@]/#/-d }"
# The vhosts include these, which certbot's nginx plugin writes and
# `certonly --webroot` doesn't. The settings are certbot's own.
if [ ! -f /etc/letsencrypt/options-ssl-nginx.conf ]; then
  sudo tee /etc/letsencrypt/options-ssl-nginx.conf > /dev/null <<'NGINX'
ssl_session_cache shared:le_nginx_SSL:10m;
ssl_session_timeout 1440m;
ssl_session_tickets off;
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
ssl_ciphers "ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384";
NGINX
fi
[ -f /etc/letsencrypt/ssl-dhparams.pem ] || sudo openssl dhparam -out /etc/letsencrypt/ssl-dhparams.pem 2048
sudo systemctl enable --now certbot-renew.timer
# alliance.conf, which the first deploy writes, takes over port 80.
sudo rm -f /etc/nginx/conf.d/alliance-bootstrap.conf
echo "thursday's host is ready; run the Deploy thursday workflow from main"
