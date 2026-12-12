#!/bin/bash
set -e

export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"

cd /home/user-api/htdocs/api.jeitdev.com/api

COMMIT=$(git rev-parse HEAD)

echo "Deploying API commit: $COMMIT"

npm ci
NODE_ENV=production npm run check:env
npx prisma generate
npm run type-check
npx prisma migrate deploy

pm2 startOrReload ecosystem.config.cjs --update-env

port=$(node --env-file=.env -p 'process.env.PORT')
curl --fail --silent --show-error --connect-timeout 2 --max-time 5 \
  --retry 8 --retry-delay 2 --retry-connrefused \
  "http://127.0.0.1:$port/api/v1/health/ready"
pm2 jlist | node -e '
const apps = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
if (!apps.some((app) => { return app.name === "email-worker" && app.pm2_env.status === "online"; })) {
  process.exit(1);
}'
echo "API deployed successfully: $COMMIT"
