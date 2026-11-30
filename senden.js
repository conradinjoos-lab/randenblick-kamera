'use strict';
// Automatisch senden (nur mit privatem Link #eingang=...). Jedes Foto wird auf dem Handy verschlüsselt;
// der Speicher im Internet sieht nur unlesbare Daten. Ohne den Link sendet die App nichts.
const RBSenden = (() => {
  // Nur genau EIN Link ist gültig: SHA-256 der Einstellung. Ein fremder Link kann die Fotos nicht umleiten.
  const ERLAUBT = '25a2c2405262f8aab26d3ad7539c86847bebfdff8acb86fd5562171ef88f35c8';
  const enc = new TextEncoder();
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));

  async function einstellung(code) {
    if (!/^[A-Za-z0-9_-]{20,600}$/.test(code || '') || await sha(code) !== ERLAUBT) return null;
    const e = JSON.parse(new TextDecoder().decode(b64(code)));
    const k = b64(e.k);
    if (!/^(https:\/\/[a-z0-9.-]+\.workers\.dev|http:\/\/127\.0\.0\.1:\d+)$/.test(e.u) || k.length !== 65) return null;
    return { u: e.u, t: e.t, k };
  }
  // Aufbau: 1 | Einmal-Schlüssel (65) | IV (12) | AES-GCM( Länge (4) | JSON | JPEG ). Zusatzdaten: id.
  async function verpacken(foto, pub, id) {
    const kopf = enc.encode(JSON.stringify({ name: foto.name, meta: foto.meta }));
    const jpg = new Uint8Array(await foto.blob.arrayBuffer());
    const klar = new Uint8Array(4 + kopf.length + jpg.length);
    new DataView(klar.buffer).setUint32(0, kopf.length);
    klar.set(kopf, 4); klar.set(jpg, 4 + kopf.length);
    const alg = { name: 'ECDH', namedCurve: 'P-256' };
    const paar = await crypto.subtle.generateKey(alg, false, ['deriveBits']);
    const ein = new Uint8Array(await crypto.subtle.exportKey('raw', paar.publicKey));
    const ziel = await crypto.subtle.importKey('raw', pub, alg, false, []);
    const hk = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'ECDH', public: ziel }, paar.privateKey, 256), 'HKDF', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: ein, info: enc.encode('rb-foto-1') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const zu = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(id) }, key, klar);
    return new Blob([new Uint8Array([1]), ein, iv, zu]);
  }
  // Fehler mit .status = der Speicher hat abgelehnt, mit .foto = nur dieses eine Foto geht nicht.
  async function eines(foto, e, stopp) {
    const id = await sha(e.t + '|' + foto.name);       // ohne den Link lässt sich der Name nicht aus der Kennung erraten
    let body;
    try { body = await verpacken(foto, e.k, id); } catch (x) { throw Object.assign(new Error('Foto nicht lesbar'), { foto: true }); }
    const ac = new AbortController(), uhr = setTimeout(() => ac.abort(), Math.max(180000, body.size / 10)), ab = () => ac.abort();
    if (stopp) { if (stopp.aborted) ac.abort(); stopp.addEventListener('abort', ab); }
    try {
      const r = await fetch(e.u + '/f/' + id, { method: 'PUT', body, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: ac.signal,
        headers: { Authorization: 'Bearer ' + e.t, 'Content-Type': 'application/octet-stream' } });
      if (r.status !== 201) throw Object.assign(new Error('Antwort ' + r.status), { status: r.status, foto: r.status === 413 });
    } finally { clearTimeout(uhr); if (stopp) stopp.removeEventListener('abort', ab); }
  }
  return { einstellung, verpacken, eines, sha };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = RBSenden;
