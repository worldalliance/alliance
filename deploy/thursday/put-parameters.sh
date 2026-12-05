#!/usr/bin/env bash
#
# Puts thursday's parameters in SSM, once Terraform has created its bucket.
# Secrets are random and never printed; the one shared password, for the site
# login and every seeded account, is asked for. A parameter that already exists
# is kept, so a rerun fills in only what's missing.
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

bucket=$(terraform -chdir=terraform output -raw thursday_assets_bucket_name)

printf localhost | put /alliance/thursday/server/DB_HOST
printf alliance | put /alliance/thursday/server/DB_USERNAME
printf %s "$bucket" | put /alliance/thursday/server/ASSETS_BUCKET
for key in DB_PASSWORD JWT_SECRET JWT_REFRESH_SECRET; do
  openssl rand -hex 32 | tr -d '\n' | put "/alliance/thursday/server/$key"
done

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
