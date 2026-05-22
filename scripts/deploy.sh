#!/usr/bin/env bash
set -euo pipefail

SOURCE_DIR="/home/ubuntu/atectix/repos/mba-learning/"
TARGET_DIR="/var/www/mba-learning/"

cd "$SOURCE_DIR"
npm run build

mkdir -p "$TARGET_DIR"
rsync -a --delete --exclude .git "$SOURCE_DIR" "$TARGET_DIR"
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy

echo "Deployed MBA Learning to $TARGET_DIR"
