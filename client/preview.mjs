// Generate a portable file for exploring the student UI without SQL Server.
import { build } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
const { output } = await build({
  plugins: [
    {
      name: 'standalone-preview',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/main.jsx')) return "import './demo.js';\n" + code;
        if (id.endsWith('/src/App.jsx')) return code.replaceAll('BrowserRouter', 'HashRouter');
        if (id.endsWith('/services/api.js'))
          return "import axios from 'axios'; let token; export const setStoredToken=t=>token=t, getStoredToken=()=>token, clearStoredToken=()=>token=null; export default axios.create();";
        if (id.endsWith('/pages/auth/LoginPage.jsx') || id.endsWith('/pages/auth/RegisterPage.jsx'))
          return `export default function PreviewLogin() {return <section className="card mx-auto max-w-lg p-8 my-12">
          <h1 className="font-bold text-xl">Offline preview</h1>
          <p className="my-4">Use the connected app to sign in or register. You can also restart the preview with the sample student.</p>
          <button className="btn-primary" onClick={()=>{location.hash='/dashboard';location.reload()}}>Restart preview</button>
        </section>}`;
        if (id.endsWith('/pages/profile/SettingsPage.jsx'))
          return code.replace(
            /<form[\s\S]*?<\/form>/,
            '<div className="card p-6 lg:col-span-2">Password changes are available in the connected app.</div>'
          );
        if (id.endsWith('/layouts/PublicLayout.jsx'))
          return code.replaceAll('href="/#', 'href="#/#');
        if (id.endsWith('/src/utils/constants.js'))
          return code.replace(
            /\/avatars\/avatar-\d.svg/g,
            (path) =>
              'data:image/svg+xml;base64,' + readFileSync('public' + path).toString('base64')
          );
      }
    }
  ],
  build: {
    write: false,
    assetsInlineLimit: 100000,
    cssCodeSplit: false,
    minify: true,
    rollupOptions: { output: { inlineDynamicImports: true, format: 'iife' } }
  }
});
const js = output.find((o) => o.type === 'chunk').code;
const css = output.find((o) => o.fileName.endsWith('.css')).source;
const license = readFileSync('node_modules/@fontsource-variable/inter/LICENSE', 'utf8');
writeFileSync(
  '../SkillSwap-Preview.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SkillSwap • Offline preview</title><style>' +
    css +
    'body{padding-bottom:24px}.demo-label{position:fixed;bottom:0;left:0;right:0;text-align:center;z-index:70;background:#edf0fff5;color:#474e71;font-size:11px;padding:4px;pointer-events:none}</style>' +
    '<body><div id="root"></div><div class="demo-label">Offline preview · Sample data · Changes reset on reload</div><script>' +
    js.replaceAll('</script', '<\\/script') +
    '</script><!--' +
    license +
    '--></body></html>'
);
