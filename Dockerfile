# ChatX: Chatwoot (fazer-ai) + reviewed Arabic translation + ChatX branding.
# Rebuilds only the frontend assets and brand files on top of the published
# image; everything else (Ruby app, connector, DB) is untouched.
ARG BASE=ghcr.io/fazer-ai/chatwoot:v4.20.2-fazer-ai.154
ARG BRAND=ChatX

FROM node:24.22.1-alpine AS node

FROM ${BASE} AS build
ARG BRAND
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -sf ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && npm install -g pnpm@10.2.0 --no-fund --no-audit
WORKDIR /app
# dependencies first: cached until package.json / lockfile change
RUN pnpm i --frozen-lockfile
COPY locale/dashboard/ar/ app/javascript/dashboard/i18n/locale/ar/
COPY locale/fazer-ai/ar/ app/javascript/dashboard/i18n/fazer-ai/locale/ar/
# brand name in every interface text (dashboard, widget, survey, portal - all languages),
# a few hard-coded strings, and no "powered by fazer.ai" footer on the login page
RUN find app/javascript -path '*/i18n/*' -name '*.json' -exec sed -i "s/\bChatwoot\b/${BRAND}/g" {} + \
 && sed -i "s/Chatwoot Two-Factor/${BRAND} Two-Factor/; s/ - Chatwoot Widget Test/ - ${BRAND} Widget Test/" \
      app/javascript/dashboard/routes/dashboard/settings/profile/MfaSetupWizard.vue \
      app/javascript/dashboard/modules/widget-preview/components/Widget.vue \
 && node -e 'const fs=require("fs"),f=process.argv[1];fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace(/\s*<p\s+v-if="globalConfig\.displayManifest"[^>]*>\s*powered by[\s\S]*?<\/p>/,""))' \
      app/javascript/v3/views/login/Index.vue \
 && ! grep -q 'fazer.ai' app/javascript/v3/views/login/Index.vue
RUN SECRET_KEY_BASE=precompile_placeholder RAILS_ENV=production RAILS_LOG_TO_STDOUT=enabled \
    NODE_OPTIONS="--max-old-space-size=4096 --openssl-legacy-provider" \
    bundle exec rake assets:precompile
# favicons, app icons and SVG logos rendered from brand/
COPY brand/ /tmp/brand/
# the base image ships its own libvips without SVG support; use sharp's bundled one
ENV SHARP_IGNORE_GLOBAL_LIBVIPS=1
RUN cd /tmp/brand && npm install --no-save --no-fund --no-audit --include=optional sharp@0.34.4 \
 && node -e 'console.log("svg input:", require("sharp").format.svg.input.buffer)' \
 && mkdir -p /tmp/brand-out && node gen-icons.mjs /tmp/brand-out

FROM ${BASE}
ARG BRAND
COPY --from=build /app/public/vite /app/public/vite
COPY --from=build /tmp/brand-out/ /app/public/
COPY locale/dashboard/ar/ /app/app/javascript/dashboard/i18n/locale/ar/
COPY locale/fazer-ai/ar/ /app/app/javascript/dashboard/i18n/fazer-ai/locale/ar/
# server-rendered e-mail layout fallback name
RUN sed -i "s/assign brand_name = 'Chatwoot'/assign brand_name = '${BRAND}'/" /app/app/views/layouts/mailer/base.liquid
