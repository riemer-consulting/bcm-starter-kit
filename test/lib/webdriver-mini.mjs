/**
 * Minimaler W3C-WebDriver-Client ohne Abhängigkeiten (Node >= 18, fetch).
 * Zweck: Tests in WebKitGTK (WebKitWebDriver + MiniBrowser) — eine echte
 * WebKit-Engine, aber NICHT Apple Safari (siehe audit/23_BROWSER_COMPATIBILITY.md).
 */
import { spawn } from 'node:child_process';
import net from 'node:net';

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function freePort() {
  return new Promise((res, rej) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); s.on('error', rej); });
}
export async function startWebKit({ browserBinary = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', driver = 'WebKitWebDriver' } = {}) {
  const port = await freePort();
  const proc = spawn(driver, ['--port=' + port, '--host=127.0.0.1'], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { const r = await fetch(base + '/status'); if (r.ok) break; } catch (e) {} await sleep(100); }
  const caps = { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: browserBinary, args: ['--automation'] } } } };
  const res = await (await fetch(base + '/session', { method: 'POST', body: JSON.stringify(caps), headers: { 'content-type': 'application/json' } })).json();
  if (!res.value || !res.value.sessionId) { proc.kill(); throw new Error('WebDriver-Sitzung fehlgeschlagen: ' + JSON.stringify(res).slice(0, 300)); }
  const sid = res.value.sessionId;
  const cmd = async (method, path, body) => {
    const r = await fetch(`${base}/session/${sid}${path}`, { method, body: body ? JSON.stringify(body) : undefined, headers: { 'content-type': 'application/json' } });
    const j = await r.json();
    if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message);
    return j.value;
  };
  return {
    capabilities: res.value.capabilities,
    goto: url => cmd('POST', '/url', { url }),
    /** führt eine Funktion (als Quelltext) im Seitenkontext aus; args werden übergeben */
    exec: (fnSource, ...args) => cmd('POST', '/execute/sync', { script: `return (${fnSource}).apply(null, arguments)`, args }),
    execAsync: (fnSource, ...args) => cmd('POST', '/execute/async', { script: `const done = arguments[arguments.length-1]; Promise.resolve((${fnSource}).apply(null, Array.prototype.slice.call(arguments,0,-1))).then(v=>done({ok:true,v}), e=>done({ok:false,e:String(e&&e.message||e)}));`, args }),
    find: css => cmd('POST', '/element', { using: 'css selector', value: css }),
    click: async css => { const el = await cmd('POST', '/element', { using: 'css selector', value: css }); const id = Object.values(el)[0]; return cmd('POST', `/element/${id}/click`, {}); },
    type: async (css, text) => { const el = await cmd('POST', '/element', { using: 'css selector', value: css }); const id = Object.values(el)[0]; return cmd('POST', `/element/${id}/value`, { text }); },
    timeouts: t => cmd('POST', '/timeouts', t),
    alertAccept: () => cmd('POST', '/alert/accept', {}).catch(() => {}),
    sleep,
    quit: async () => { try { await cmd('DELETE', ''); } catch (e) {} proc.kill(); }
  };
}
