# Chatwoot (fazer-ai) + reviewed Arabic translation.
# Rebuilds only the frontend assets with our ar locale files on top of the
# published image; everything else (Ruby app, connector, DB) is untouched.
ARG BASE=ghcr.io/fazer-ai/chatwoot:v4.20.2-fazer-ai.154

FROM node:24.22.1-alpine AS node

FROM ${BASE} AS build
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -sf ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && npm install -g pnpm@10.2.0 --no-fund --no-audit
WORKDIR /app
# dependencies first: cached until package.json / lockfile change
RUN pnpm i --frozen-lockfile
COPY locale/dashboard/ar/ app/javascript/dashboard/i18n/locale/ar/
COPY locale/fazer-ai/ar/ app/javascript/dashboard/i18n/fazer-ai/locale/ar/
RUN SECRET_KEY_BASE=precompile_placeholder RAILS_ENV=production RAILS_LOG_TO_STDOUT=enabled \
    NODE_OPTIONS="--max-old-space-size=4096 --openssl-legacy-provider" \
    bundle exec rake assets:precompile

FROM ${BASE}
COPY --from=build /app/public/vite /app/public/vite
COPY locale/dashboard/ar/ /app/app/javascript/dashboard/i18n/locale/ar/
COPY locale/fazer-ai/ar/ /app/app/javascript/dashboard/i18n/fazer-ai/locale/ar/
