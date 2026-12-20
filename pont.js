// Données et micro de Jumo hors de Claude.
// Sans config.js rempli : tout reste sur l'appareil. Avec Firebase + code du foyer : partagé en direct.
{
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/firebase-";
  const lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ecrire = (k, v) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  const objet = v => v && typeof v === "object" && !Array.isArray(v);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const cfg = window.JUMO_FIREBASE || null;

  // Lien d'invitation : …/#foyer=CODE. Le code est gardé sur l'appareil, puis effacé de l'adresse.
  function invitation() {
    const m = location.hash.match(/^#foyer=([\w-]{8,})$/); if (!m) return false;
    ecrire("jumo-foyer", m[1]); history.replaceState(null, "", location.pathname); return true;
  }
  invitation();
  addEventListener("hashchange", () => { if (invitation()) location.reload(); });
  const foyer = () => lire("jumo-foyer");

  /* ---------- sur l'appareil ---------- */
  const chargeLocal = () => { try { return new Map(Object.entries(JSON.parse(lire("jumo-data") || "{}"))); } catch { return new Map(); } };
  function local() {
    let D = chargeLocal(); const L = new Set();
    const fire = () => setTimeout(() => L.forEach(f => f()), 0);
    const garde = () => { ecrire("jumo-data", JSON.stringify(Object.fromEntries(D))); fire(); };
    addEventListener("storage", e => { if (e.key === "jumo-data") { D = chargeLocal(); fire(); } });
    const mer = (a, b) => { const o = { ...a }; for (const k in b) o[k] = objet(b[k]) ? mer(o[k] || {}, b[k]) : b[k]; return o; };
    const meta = { fromCache: false }, id = p => p.split("/").pop();
    const snap = p => ({ id: id(p), exists: D.has(p), data: () => D.has(p) ? structuredClone(D.get(p)) : undefined, metadata: meta });
    const ecoute = (f, g) => { const x = () => f(g()); L.add(x); setTimeout(x, 0); return () => L.delete(x); };
    const doc = p => ({ id: id(p), get: async () => snap(p), set: async v => { D.set(p, structuredClone(v)); garde(); }, update: async v => { if (!D.has(p)) throw { code: "not-found" }; D.set(p, mer(D.get(p), v)); garde(); }, delete: async () => { D.delete(p); garde(); }, onSnapshot: f => ecoute(f, () => snap(p)) });
    const col = (c, tri, max) => ({
      doc: i => doc(c + "/" + (i || crypto.randomUUID())), add: async v => { const d = doc(c + "/" + crypto.randomUUID()); await d.set(v); return d; },
      orderBy: (k, s) => col(c, [k, s === "desc" ? -1 : 1], max), limit: n => col(c, tri, n),
      onSnapshot: f => ecoute(f, () => { let l = [...D.keys()].filter(k => k.startsWith(c + "/")).map(snap); if (tri) l.sort((a, b) => (a.data()[tri[0]] < b.data()[tri[0]] ? -1 : 1) * tri[1]); return { docs: max ? l.slice(0, max) : l, metadata: meta }; })
    });
    return { doc, collection: c => col(c) };
  }

  /* ---------- partagé (Firestore) ---------- */
  // Firestore refuse les tableaux dans des tableaux : ces champs voyagent en texte JSON.
  const enc = v => Array.isArray(v) ? (v.some(x => x && typeof x === "object") ? { _j: JSON.stringify(v) } : v) : objet(v) ? Object.fromEntries(Object.entries(v).filter(e => e[1] !== undefined).map(([k, x]) => [k, enc(x)])) : v;
  const dec = v => objet(v) ? ("_j" in v ? JSON.parse(v._j) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]))) : v;
  async function partage(code) {
    const [A, F] = await Promise.all([import(SDK + "app.js"), import(SDK + "firestore.js")]);
    const app = A.initializeApp(cfg);
    let fs; try { fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch { fs = F.getFirestore(app); }
    const R = "foyers/" + code + "/";
    // Hors connexion, Firestore n'accuse réception qu'au retour du réseau : on n'attend pas au-delà de 2,5 s.
    const envoi = p => Promise.race([p, new Promise(r => setTimeout(r, 2500))]);
    const snap = s => ({ id: s.id, exists: s.exists(), data: () => s.exists() ? dec(s.data()) : undefined, metadata: s.metadata });
    const plat = (o, pre = []) => Object.entries(o).flatMap(([k, v]) => objet(v) && !("_j" in v) ? plat(v, [...pre, k]) : [new F.FieldPath(...pre, k), v]);
    const opt = { includeMetadataChanges: true };
    const env = r => ({ id: r.id, get: async () => snap(await F.getDoc(r)), set: v => envoi(F.setDoc(r, enc(v))), update: v => envoi(F.updateDoc(r, ...plat(enc(v)))), delete: () => envoi(F.deleteDoc(r)), onSnapshot: (f, e) => F.onSnapshot(r, opt, s => f(snap(s)), e) });
    const col = (c, q) => ({
      doc: i => env(i ? F.doc(c, i) : F.doc(c)), add: async v => { const d = env(F.doc(c)); await d.set(v); return d; },
      orderBy: (k, s) => col(c, F.query(q, F.orderBy(k, s))), limit: n => col(c, F.query(q, F.limit(n))),
      onSnapshot: (f, e) => F.onSnapshot(q, opt, s => f({ docs: s.docs.map(snap), metadata: s.metadata }), e)
    });
    const db = { doc: p => env(F.doc(fs, R + p)), collection: p => { const c = F.collection(fs, R + p); return col(c, c); } };
    // Premier partage : le stock de cet appareil part dans la base si elle est encore vide.
    const D = chargeLocal();
    if (D.size) F.getDocsFromServer(F.collection(fs, R + "stock")).then(async s => { if (s.empty) for (const [p, v] of D) await db.doc(p).set(v); ecrire("jumo-data", null); }).catch(console.warn);
    return db;
  }

  /* ---------- micro du navigateur ---------- */
  function dictee() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
    let r = null, etat = () => {}, fin = () => {}, part = () => {}, clos = null;
    return {
      onState: f => etat = f, onFinal: f => fin = f, onPartial: f => part = f,
      start: () => new Promise((ok, ko) => {
        r = new R(); r.lang = "fr-FR"; r.interimResults = true; r.continuous = false;
        etat({ state: "starting" });
        r.onstart = () => { etat({ state: "listening" }); ok(); };
        r.onresult = e => { let t = ""; for (let i = e.resultIndex; i < e.results.length; i++) e.results[i].isFinal ? fin({ text: " " + e.results[i][0].transcript }) : t += e.results[i][0].transcript; part({ text: t }); };
        r.onerror = e => ko({ code: e.error === "not-allowed" ? "not_granted" : e.error === "aborted" ? "stopped" : e.error });
        r.onend = () => { etat({ state: "idle" }); ko({ code: "stopped" }); clos?.(); clos = null; };
        r.start();
      }),
      stop: () => new Promise(ok => { clos = ok; r.stop(); })
    };
  }

  let base;
  window.claude = { use: async n => n === "db" ? base ||= (cfg && foyer() ? partage(foyer()) : local()) : n === "dictation" ? dictee() : null };

  /* ---------- réglage du partage, dans « Chez nous » ---------- */
  window.PONT = {
    boite: () => `<div class="box"><h2>Partage entre téléphones</h2>${!cfg ? `<p class="mut">Pour l'instant, vos données restent sur cet appareil. Le partage n'est pas encore activé.</p>`
      : foyer() ? `<p class="mut" style="margin-bottom:10px">Cet appareil partage le garde-manger du foyer. Envoyez le lien uniquement aux personnes du foyer : il donne accès à tout.</p><div class="act"><button class="b" id="pinvite">Copier le lien d'invitation</button><button class="b s" id="pquitte">Déconnecter cet appareil</button></div>`
      : `<p class="mut">Entrez le code du foyer pour partager le même stock sur tous vos appareils.</p><div class="row" style="margin-top:10px"><input class="g" type="text" id="pcode" aria-label="Code du foyer" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="b" id="pjoin">Rejoindre</button></div>`}</div>`
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "pjoin") { const c = document.getElementById("pcode").value.trim().replace(/^.*#foyer=/, ""); if (!/^[\w-]{8,}$/.test(c)) { b.textContent = "Code incorrect"; return; } ecrire("jumo-foyer", c); location.reload(); }
    if (b.id === "pquitte") { ecrire("jumo-foyer", null); location.reload(); }
    if (b.id === "pinvite") { const l = location.origin + location.pathname + "#foyer=" + foyer(); try { await navigator.clipboard.writeText(l); b.textContent = "Lien copié"; } catch { b.insertAdjacentHTML("afterend", `<input type="text" readonly value="${esc(l)}">`); } }
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(console.warn);
}
