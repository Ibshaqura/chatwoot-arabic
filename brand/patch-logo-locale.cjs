// Makes the interface show brand-assets/<name>_ar.svg instead of <name>.svg when the page
// language is Arabic (window.chatwootConfig.selectedLocale), for the default logo paths only.
// Usage: node patch-logo-locale.cjs app/javascript/shared/store/globalConfig.js
const fs = require('fs');
const file = process.argv[2];
let src = fs.readFileSync(file, 'utf8');

const helper = `
const brandLocale = String((window.chatwootConfig || {}).selectedLocale || '').toLowerCase();
const localizedLogo = (url, name) =>
  brandLocale.startsWith('ar') && url === \`/brand-assets/\${name}.svg\`
    ? \`/brand-assets/\${name}_ar.svg\`
    : url;
`;
const anchor = '\nconst state = {';
if (!src.includes(anchor)) throw new Error('state anchor not found');
src = src.replace(anchor, `${helper}${anchor}`);

const before = src;
src = src.replace(/\n  logo,\n  logoDark,\n/, "\n  logo: localizedLogo(logo, 'logo'),\n  logoDark: localizedLogo(logoDark, 'logo_dark'),\n");
if (src === before) throw new Error('logo fields not found');
fs.writeFileSync(file, src);
console.log('logo now follows the interface language');
