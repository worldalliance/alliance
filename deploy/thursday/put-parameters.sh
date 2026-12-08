#!/usr/bin/env bash
#
# Puts thursday's parameters in SSM, once Terraform has created its bucket.
# Secrets are random and never printed. Asked for: the Google OAuth client
# that oauth2-proxy signs people in with, and the one shared password for every
# seeded account and the smoke checks. A parameter that already exists is
# kept, so a rerun fills in only what's missing.
#
#   AWS_PROFILE=<admin profile> bash deploy/thursday/put-parameters.sh

set -euo pipefail
cd "$(dirname "$0")/../.."

REGION=us-west-2
LOGIN_USER=alliance

exists() { aws ssm get-parameter --region "$REGION" --name "$1" > /dev/null 2>&1; }

# The value arrives on stdin, keeping it out of the process list.
put() {
  if exists "$1"; then
    echo "kept    $1"
    cat > /dev/null
    return
  fi
  aws ssm put-parameter --region "$REGION" --name "$1" --type SecureString \
    --value file:///dev/stdin > /dev/null
  echo "created $1"
}

printf localhost | put /alliance/thursday/server/DB_HOST
printf alliance | put /alliance/thursday/server/DB_USERNAME
# Terraform's output needs an initialized terraform/, so it's read only when
# the parameter is missing.
if exists /alliance/thursday/server/ASSETS_BUCKET; then
  echo "kept    /alliance/thursday/server/ASSETS_BUCKET"
else
  terraform -chdir=terraform output -raw thursday_assets_bucket_name \
    | put /alliance/thursday/server/ASSETS_BUCKET
fi
for key in DB_PASSWORD JWT_SECRET JWT_REFRESH_SECRET; do
  openssl rand -hex 32 | tr -d '\n' | put "/alliance/thursday/server/$key"
done
# oauth2-proxy takes a 32-byte cookie secret; 16 random bytes in hex are 32.
openssl rand -hex 16 | tr -d '\n' | put /alliance/thursday/access/OAUTH2_PROXY_COOKIE_SECRET

if ! exists /alliance/thursday/access/OAUTH2_PROXY_CLIENT_ID; then
  read -rp "Google OAuth client ID for thursday: " client_id
  printf %s "$client_id" | put /alliance/thursday/access/OAUTH2_PROXY_CLIENT_ID
fi
if ! exists /alliance/thursday/access/OAUTH2_PROXY_CLIENT_SECRET; then
  read -rsp "Its client secret: " client_secret && echo
  printf %s "$client_secret" | put /alliance/thursday/access/OAUTH2_PROXY_CLIENT_SECRET
fi

login=(/alliance/thursday/seed/SEED_PASSWORD_HASH /alliance/thursday/access/HTPASSWD /alliance/thursday/ci/BASIC_AUTH)
missing=false
for name in "${login[@]}"; do exists "$name" || missing=true; done
if [ "$missing" = false ]; then
  echo "kept    the shared password's parameters"
  exit 0
fi
# Its three parameters must agree, so they are written together.
for name in "${login[@]}"; do
  exists "$name" && { echo "delete ${login[*]} to set a new shared password" >&2; exit 1; }
done

read -rsp "Shared password for thursday: " password && echo
read -rsp "Again: " again && echo
[ "$password" = "$again" ] || { echo "the passwords differ" >&2; exit 1; }
[ ${#password} -ge 12 ] || { echo "use at least 12 characters" >&2; exit 1; }

# bcryptjs is what the server checks passwords with; the host's nginx reads the
# same $2b$ hashes.
hash=$(cd server && PASSWORD=$password bun -e \
  'import bcrypt from "bcryptjs"; process.stdout.write(bcrypt.hashSync(process.env.PASSWORD, 10))')
printf %s "$hash" | put /alliance/thursday/seed/SEED_PASSWORD_HASH
printf %s "$LOGIN_USER:$hash" | put /alliance/thursday/access/HTPASSWD
printf %s "$LOGIN_USER:$password" | put /alliance/thursday/ci/BASIC_AUTH
echo "the site login is $LOGIN_USER and that password"
