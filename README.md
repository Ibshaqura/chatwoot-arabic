# chatwoot-arabic

[Chatwoot](https://github.com/chatwoot/chatwoot) ([fazer-ai fork](https://github.com/fazer-ai/chatwoot)) with a
reviewed **Modern Standard Arabic** interface translation: consistent, well-known technical terms
(see [GLOSSARY.md](GLOSSARY.md)).

- `locale/dashboard/ar/*.json` – the Arabic dashboard strings (replace upstream's `ar` files).
- `Dockerfile` – takes the published fazer-ai image, rebuilds only the frontend assets with these files.
- `.github/workflows/build.yml` – builds on GitHub and publishes `ghcr.io/ibshaqura/chatwoot-arabic`.
- `cw-i18n.mjs` – helper used to export/apply/validate translations against a Chatwoot checkout
  (placeholders `{x}`, `%{x}`, `@:links`, HTML tags and plural `|` must match English).

The translation files keep the license of the project they come from (MIT, see upstream).
