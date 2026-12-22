(function () {
  const $ = id => document.getElementById(id);
  async function abrir(code) {
    const buf = new Uint8Array(await (await fetch('app.bin', { cache: 'no-store' })).arrayBuffer());
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: buf.slice(0, 16), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(16, 28) }, key, buf.slice(28));
    const app = JSON.parse(await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    const real = window.fetch.bind(window);
    window.fetch = (u, o) => {
      const m = String(u).match(/^data\/([^?]+)/);
      if (m && m[1].endsWith('.enc')) return Promise.resolve(new Response('', { status: 404 }));
      if (m && m[1] in app.data) return Promise.resolve(new Response(app.data[m[1]]));
      return real(u, o);
    };
    sessionStorage.setItem('prueba_req_code', code);
    app.files.forEach(f => { const s = document.createElement('script'); s.textContent = f.code; document.body.appendChild(s); });
    $('gate').remove();
    document.dispatchEvent(new Event('DOMContentLoaded'));
  }
  $('gate-form').onsubmit = e => {
    e.preventDefault(); $('gate-msg').textContent = 'Abriendo…';
    abrir($('gate-code').value.trim()).catch(() => { $('gate-msg').textContent = 'Código incorrecto'; });
  };
  $('gate-clear').onclick = () => {
    if (!confirm('¿Borrar todas las requisiciones y usuarios de prueba de este navegador?')) return;
    Object.keys(localStorage).filter(k => k.startsWith('prueba_req_')).forEach(k => localStorage.removeItem(k));
    sessionStorage.removeItem('prueba_req_code');
    indexedDB.deleteDatabase('capacitacion_docs');
    $('gate-msg').textContent = 'Datos borrados';
  };
  const c = sessionStorage.getItem('prueba_req_code');
  if (c) abrir(c).catch(() => sessionStorage.removeItem('prueba_req_code'));
})();
