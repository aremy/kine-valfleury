#!/bin/bash
# Uploads _site/ to the OVH hosting over SFTP.
# Needs: OVH_HOST, OVH_USER, OVH_PASSWORD, OVH_KNOWN_HOSTS
# Optional: OVH_DIR (default: www), OVH_PORT (default: 22)
set -euo pipefail

: "${OVH_HOST:?missing}" "${OVH_USER:?missing}" "${OVH_PASSWORD:?missing}"
DIR="${OVH_DIR:-www}"
PORT="${OVH_PORT:-22}"

# The upload deletes old files: never run it on a missing or incomplete build
for f in .htaccess index.html en/index.html 404.html sw.js assets/js/main.js img/bg-hero.webp; do
  if [ ! -s "_site/$f" ]; then
    echo "Incomplete build: _site/$f is missing. Nothing was deployed." >&2
    exit 1
  fi
done

# The password is only sent to a server whose key we already know
if [ -z "${OVH_KNOWN_HOSTS:-}" ]; then
  echo "OVH_KNOWN_HOSTS is not set. Nothing was deployed." >&2
  echo "Save the lines below as the OVH_KNOWN_HOSTS repository variable, then run this again:" >&2
  ssh-keyscan -p "$PORT" "$OVH_HOST" 2>/dev/null || echo "(no answer from $OVH_HOST: is SFTP enabled?)" >&2
  exit 1
fi

known_hosts="$(mktemp)"
trap 'rm -f "$known_hosts"' EXIT
printf '%s\n' "$OVH_KNOWN_HOSTS" > "$known_hosts"

export LFTP_PASSWORD="$OVH_PASSWORD"

# Assets go first and old files are deleted last, so a page never points to a missing file
lftp -f /dev/stdin <<LFTP
set cmd:fail-exit yes
set net:max-retries 3
set net:timeout 30
set sftp:auto-confirm no
set sftp:connect-program "ssh -a -x -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$known_hosts"
open --env-password -u "$OVH_USER" -p $PORT "sftp://$OVH_HOST"
mirror --reverse --transfer-all --no-perms --exclude-glob *.html _site/ "$DIR/"
mirror --reverse --transfer-all --no-perms --include-glob *.html _site/ "$DIR/"
mirror --reverse --delete --no-perms --exclude ^\.well-known/ _site/ "$DIR/"
bye
LFTP

echo "Deployed to $OVH_HOST"
