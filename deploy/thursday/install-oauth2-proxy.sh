#!/usr/bin/env bash
#
# Installs or updates oauth2-proxy on thursday's host and restarts it, from the
# deploy. Runs under secrets_run.sh, which sets HTPASSWD,
# OAUTH2_PROXY_CLIENT_ID, OAUTH2_PROXY_CLIENT_SECRET and
# OAUTH2_PROXY_COOKIE_SECRET from /alliance/thursday/access/. The config and
# unit come from deploy/thursday/, uploaded to ~.

set -euo pipefail

VERSION=v7.15.6
SHA256=91b3e86d9c2de679a516e6696704e3fd1acf67e8b8f7be77b618f086f72fb1f0

: "${HTPASSWD:?}" "${OAUTH2_PROXY_CLIENT_ID:?}" "${OAUTH2_PROXY_CLIENT_SECRET:?}" "${OAUTH2_PROXY_COOKIE_SECRET:?}"

if ! /usr/local/bin/oauth2-proxy --version 2> /dev/null | grep -qF "oauth2-proxy $VERSION "; then
  name=oauth2-proxy-$VERSION.linux-amd64
  dir=$(mktemp -d)
  curl -fsSL -o "$dir/$name.tar.gz" \
    "https://github.com/oauth2-proxy/oauth2-proxy/releases/download/$VERSION/$name.tar.gz"
  echo "$SHA256  $dir/$name.tar.gz" | sha256sum -c --quiet
  tar -xzf "$dir/$name.tar.gz" -C "$dir"
  sudo install -m 755 "$dir/$name/oauth2-proxy" /usr/local/bin/oauth2-proxy
  rm -rf "$dir"
fi

id oauth2-proxy > /dev/null 2>&1 || sudo useradd --system --no-create-home --shell /sbin/nologin oauth2-proxy
sudo install -d -m 750 -o root -g oauth2-proxy /etc/oauth2-proxy
# Each file gets its mode before its contents. printf is a builtin, so the
# secrets reach tee on stdin, not in a command line.
sudo install -m 600 -o root -g root /dev/null /etc/oauth2-proxy/thursday.env
printf 'OAUTH2_PROXY_CLIENT_ID=%s\nOAUTH2_PROXY_CLIENT_SECRET=%s\nOAUTH2_PROXY_COOKIE_SECRET=%s\n' \
  "$OAUTH2_PROXY_CLIENT_ID" "$OAUTH2_PROXY_CLIENT_SECRET" "$OAUTH2_PROXY_COOKIE_SECRET" \
  | sudo tee /etc/oauth2-proxy/thursday.env > /dev/null
sudo install -m 640 -o root -g oauth2-proxy /dev/null /etc/oauth2-proxy/thursday.htpasswd
printf '%s\n' "$HTPASSWD" | sudo tee /etc/oauth2-proxy/thursday.htpasswd > /dev/null
sudo install -m 640 -o root -g oauth2-proxy ~/oauth2-proxy.cfg /etc/oauth2-proxy/thursday.cfg
sudo install -m 644 ~/oauth2-proxy.service /etc/systemd/system/oauth2-proxy.service
sudo systemctl daemon-reload
sudo systemctl enable oauth2-proxy
sudo systemctl restart oauth2-proxy

for _ in $(seq 20); do
  code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4180/ping || true)
  [ "$code" = 200 ] && { echo "oauth2-proxy $VERSION is up"; exit 0; }
  sleep 1
done
sudo journalctl -u oauth2-proxy -n 30 --no-pager
echo "oauth2-proxy did not come up" >&2
exit 1
