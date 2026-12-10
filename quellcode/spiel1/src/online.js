/* ===== Gemeinsame Online-Bestenliste (Supabase). Ohne Zugangsdaten läuft alles lokal weiter. ===== */
const KALK_ONLINE = (() => {
  const cfg = (typeof window !== 'undefined' && window.KALK_CONFIG) || {};
  const url = (cfg.supabaseUrl || '').replace(/\/$/, ''), key = cfg.supabaseKey || '';
  const an = !!(url && key);
  const kopf = { apikey: key, 'Content-Type': 'application/json' };
  if (/^eyJ/.test(key)) kopf.Authorization = 'Bearer ' + key; /* alte JWT-Schlüssel; neue sb_publishable-Schlüssel nur als apikey */
  const NEIN = ['arsch', 'fick', 'fuck', 'hure', 'nazi', 'hitler', 'nutte', 'wichs', 'schlampe', 'fotze', 'missgeburt', 'spast', 'bitch', 'cunt', 'nigg', 'neger', 'kanake', 'schwuchtel', 'penis', 'vagina', 'porn'];
  function sauber(n) {
    let s = String(n || '').normalize('NFC').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
    const flach = s.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a');
    if (!s || NEIN.some(w => flach.includes(w))) s = 'Azubi';
    return s;
  }
  async function laden(spiel, n = 50) {
    if (!an) return null;
    const r = await fetch(`${url}/rest/v1/bestenliste?spiel=eq.${encodeURIComponent(spiel)}&select=id,name,punkte,lkw,reihen,sohle,sterne,created_at&order=punkte.desc&limit=${n}`, { headers: kopf });
    if (!r.ok) throw new Error('laden ' + r.status);
    return (await r.json()).map(e => ({ ...e, id: 'o' + e.id }));
  }
  async function eintragen(spiel, e) {
    if (!an) return null;
    const body = { spiel, name: sauber(e.name), punkte: Math.max(0, Math.round(e.punkte || 0)), lkw: Math.max(0, e.lkw | 0), reihen: Math.max(0, e.reihen | 0), sohle: Math.max(0, e.sohle | 0), sterne: Math.max(0, e.sterne | 0) };
    const r = await fetch(`${url}/rest/v1/bestenliste`, { method: 'POST', headers: { ...kopf, Prefer: 'return=representation' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('eintragen ' + r.status);
    const d = await r.json(); return d && d[0] ? { ...d[0], id: 'o' + d[0].id } : null;
  }
  return { an, laden, eintragen, sauber };
})();
