#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

URL=$(docker compose logs --no-color cloudflared 2>/dev/null \
  | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -1)

if [ -z "$URL" ]; then
  echo "URL do túnel não encontrada. O cloudflared está rodando?" >&2
  echo "Inicie com: docker compose --profile tunnel up -d cloudflared" >&2
  exit 1
fi

gh variable set VITE_API_URL --body "$URL"
gh workflow run deploy-worker.yml

echo "Deploy disparado com VITE_API_URL=$URL"
