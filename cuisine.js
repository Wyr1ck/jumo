// Logique de cuisine : noms d'ingrédients, unités, régimes, matériel, dessins d'assiettes.

const strip = s => String(s ?? "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const sing = s => strip(s).split(" ").filter(Boolean).map(w => w.length > 3 ? w.replace(/[sx]$/, "") : w).join(" ");

// Noms composés à ne jamais confondre avec leur premier mot (lait de coco n'est pas du lait)
const COMP = ["pomme de terre", "patate douce", "lait de coco", "creme de coco", "noix de coco", "noix de muscade", "beurre de cacahuete",
  "haricot vert", "haricot rouge", "haricot blanc", "vin blanc", "vin rouge", "lentille corail", "lentille verte", "sauce soja", "sauce tomate",
  "concentre de tomate", "coulis de tomate", "pois chiche", "petit pois", "fromage blanc", "pate de curry", "pate brisee", "pate feuilletee", "pate sablee", "pate a pizza",
  "sucre glace", "chou fleur", "chou rouge", "chou de bruxelles", "levure chimique", "pain de mie", "nuoc mam", "vinaigre balsamique", "flocon d avoine", "lait d avoine", "lait d amande", "lait de soja",
  "creme de soja", "creme d avoine", "lait vegetal", "creme vegetale", "fleur de sel"].map(c => [sing(c), sing(c).replace(/ /g, "")]);
const ALIAS = [["tomate concassee", "tomateconserve"], ["tomate pelee", "tomateconserve"], ["tomate en conserve", "tomateconserve"], ["tomate en boite", "tomateconserve"], ["pulpe de tomate", "tomateconserve"],
  ["viande hachee", "boeuf hache"], ["steak hache", "boeuf hache"], ["fromage rape", "emmental"], ["gruyere", "emmental"], ["patate", "pommedeterre"],
  ["spaghetti", "pate spaghetti"], ["penne", "pate penne"], ["tagliatelle", "pate tagliatelle"], ["coquillette", "pate coquillette"], ["macaroni", "pate macaroni"], ["fusilli", "pate fusilli"], ["linguine", "pate linguine"], ["farfalle", "pate farfalle"], ["creme de riz", "cremederiz"]];
const STOP = new Set("de du des d la le les l a au aux en et un une frai fraiche rape rapee gro grosse petit petite grand moyen moyenne bio entier entiere demi ecreme gousse tranche filet blanc blanche jaune rouge vert verte pave cuisse escalope morceau botte brin feuille sachet boite conserve nature seche doux moulu poudre surgele cuit hache hachee jus zeste paquet pot sel_".split(" "));
const tokMemo = new Map();
function tok(name) {
  if (tokMemo.has(name)) return tokMemo.get(name);
  let s = " " + sing(name) + " ";
  for (const [a, b] of COMP) s = s.replaceAll(" " + a + " ", " " + b + " ");
  for (const [a, b] of ALIAS) s = s.replaceAll(" " + a + " ", " " + b + " ");
  let t = s.trim().split(/ +/).filter(w => !STOP.has(w));
  if (!t.length) t = s.trim().split(/ +/);
  tokMemo.set(name, t);
  return t;
}
function same(a, b) { // 3 = identique, 2 = variante, 0 = autre produit
  const x = tok(a), y = tok(b);
  if (!x[0] || !y[0]) return 0;
  const sub = (p, q) => p.every(w => q.includes(w));
  if (sub(x, y) && sub(y, x)) return 3;
  return x[0] === y[0] && (sub(x, y) || sub(y, x)) ? 2 : 0;
}
const BASIQUES = new Set(["sel", "poivre", "eau", "fleurdesel"]);
const basique = n => BASIQUES.has(tok(n)[0]) && tok(n).length === 1;
function findItem(name, items) {
  let best = null, sc = 0;
  for (const i of items) { const s = same(name, i.nom) + (i.qty > 0 ? .5 : 0); if (s >= 2 && s > sc) { sc = s; best = i; } }
  return best;
}

// Poids moyen d'une pièce (ou d'un paquet courant), pour passer de « 2 carottes » à des grammes
const POIDS = { oeuf: 55, oignon: 120, echalote: 30, ail: 5, carotte: 110, tomate: 120, courgette: 220, aubergine: 280, poivron: 160, pommedeterre: 150, patatedouce: 300, citron: 110, pomme: 160, banane: 130, poire: 160, orange: 180,
  poireau: 200, champignon: 20, concombre: 350, avocat: 180, mozzarella: 125, yaourt: 125, poulet: 150, saumon: 130, cabillaud: 150, brocoli: 400, choufleur: 800, endive: 150, patebrisee: 230, patefeuilletee: 230, jambon: 45, tortilla: 60,
  paindemie: 28, poichiche: 265, haricotrouge: 250, tomateconserve: 400, laitdecoco: 400, mai: 285, thon: 140, feta: 200, boeuf: 125, tofu: 200, potimarron: 1000, pate: 500, riz: 1000, farine: 1000, beurre: 250, emmental: 200, creme: 200, navet: 120, radi: 15, betterave: 150, lardon: 200, gnocchi: 500 };
function conv(q, from, to, name) {
  if (from === to) return q;
  if (from !== "p" && to !== "p") return q; // g et ml : équivalence 1 pour 1
  const w = tok(name).map(t => POIDS[t]).find(Boolean);
  if (!w) return null;
  return from === "p" ? q * w : q / w;
}
const UNITS = { g: ["g", 1], kg: ["g", 1000], ml: ["ml", 1], cl: ["ml", 10], L: ["ml", 1000], p: ["p", 1] };
const nf = (n, d = 2) => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: d });
function fq(q, u) {
  q = Number(q) || 0;
  if (u === "g") return q >= 1000 ? nf(q / 1000) + " kg" : nf(q, 0) + " g";
  if (u === "ml") return q >= 1000 ? nf(q / 1000) + " L" : q >= 100 ? nf(q / 10, 1) + " cl" : nf(q, 0) + " ml";
  return nf(q) + (q >= 2 ? " pièces" : " pièce");
}
const fi = (q, u) => !q ? "" : u === "p" ? nf(Math.round(q * 4) / 4 || .25) : fq(u === "g" && q > 20 ? Math.round(q / 5) * 5 : q, u);
const num = s => { const n = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
const r2 = n => Math.round(n * 100) / 100;

// Ce que contient une recette, déduit des ingrédients
const bag = s => new Set(s.split(",").flatMap(tok));
const HAS = {
  viande: bag("poulet,boeuf,porc,veau,agneau,dinde,canard,lardon,jambon,bacon,saucisse,saucisson,chorizo,steak,merguez,lapin,volaille,guanciale,pancetta,viande,magret,gelatine,coppa,rosette,andouillette,foie"),
  porc: bag("porc,lardon,jambon,bacon,saucisse,saucisson,chorizo,guanciale,pancetta,gelatine,coppa,rosette,andouillette"),
  poisson: bag("saumon,thon,cabillaud,crevette,poisson,anchois,sardine,moule,colin,truite,nuoc mam,calamar,crabe,lieu,merlu,maquereau,surimi,dorade,bar,gambas,homard,huitre"),
  lait: bag("lait,creme,beurre,fromage,mozzarella,parmesan,feta,emmental,chevre,yaourt,mascarpone,ricotta,comte,cheddar,raclette,reblochon,fromage blanc,burrata,camembert,roquefort,pecorino,halloumi,skyr,brie,gorgonzola"),
  oeuf: bag("oeuf,mayonnaise"),
  gluten: bag("pates,farine,pain,pain de mie,baguette,semoule,boulgour,sauce soja,tortilla,chapelure,biscuit,pate brisee,pate feuilletee,pate sablee,pate a pizza,nouille,gnocchi,ble,couscous,biere,seitan,lasagne,ravioli,flocon d avoine,brioche,orge,epeautre,speculoos"),
  coque: bag("amande,noix,noisette,cajou,pistache,pecan,cacahuete,beurre de cacahuete,lait d amande,praline"),
  alcool: bag("vin blanc,vin rouge,vin,biere,rhum,cognac,porto,marsala,sake,whisky"),
  miel: bag("miel")
};
const SANSGLU = new Set(["riz", "mai", "sarrasin"]);
const contient = (r, k) => r.ing.some(i => { const t = tok(i[0]); return t.some(w => HAS[k].has(w)) && !(k === "gluten" && t.some(w => SANSGLU.has(w))); });
const REGIMES = [["vegetarien", "Végétarien", ["viande", "poisson"]], ["vegetalien", "Végétalien", ["viande", "poisson", "lait", "oeuf", "miel"]], ["pesco", "Pescétarien", ["viande"]], ["sansporc", "Sans porc", ["porc"]],
  ["sansgluten", "Sans gluten", ["gluten"]], ["sanslait", "Sans produits laitiers", ["lait"]], ["sansoeuf", "Sans œufs", ["oeuf"]], ["sanscoque", "Sans fruits à coque", ["coque"]], ["sansalcool", "Sans alcool", ["alcool"]]];

const EQUIP = [
  ["Cuisson", [["plaques", "Plaques de cuisson"], ["four", "Four"], ["microondes", "Micro-ondes"], ["airfryer", "Air fryer"], ["grillepain", "Grille-pain"], ["cocottemin", "Cocotte-minute"], ["multicuiseur", "Multicuiseur (Cookeo…)"], ["thermomix", "Robot cuiseur (Thermomix…)"], ["vapeur", "Cuit-vapeur"], ["friteuse", "Friteuse"], ["barbecue", "Barbecue ou plancha"], ["raclette", "Appareil à raclette"], ["gaufrier", "Gaufrier"], ["crepiere", "Crêpière"], ["machinepain", "Machine à pain"]]],
  ["Poêles et casseroles", [["poele", "Poêle"], ["casserole", "Casserole"], ["cocotte", "Cocotte ou faitout"], ["wok", "Wok"]]],
  ["Préparation", [["mixplong", "Mixeur plongeant"], ["blender", "Blender"], ["robot", "Robot multifonction"], ["fouet", "Batteur électrique"], ["hachoir", "Hachoir"], ["balance", "Balance"], ["rape", "Râpe"], ["mandoline", "Mandoline"], ["rouleau", "Rouleau à pâtisserie"], ["passoire", "Passoire"], ["mortier", "Mortier"]]],
  ["Moules et plats", [["platgratin", "Plat à gratin"], ["plaque", "Plaque de four"], ["mouletarte", "Moule à tarte"], ["moulegateau", "Moule à gâteau ou à cake"], ["moulemuffin", "Moule à muffins"]]]
];
const EQN = Object.fromEntries(EQUIP.flatMap(g => g[1]));

const RAYONS = ["Fruits et légumes", "Frais", "Viandes et poissons", "Épicerie", "Conserves", "Épices et condiments", "Surgelés", "Boissons", "Autre"];
const RAY = [["Conserves", "tomates concassées,pois chiches,haricots rouges,haricots blancs,maïs,lait de coco,sauce tomate,concentré de tomate,coulis de tomate"],
  ["Fruits et légumes", "petits pois,oignon,echalote,ail,carotte,tomate,courgette,aubergine,poivron,pommes de terre,patate douce,citron,pomme,banane,poire,orange,poireau,champignon,concombre,avocat,brocoli,chou fleur,chou,endive,salade,epinard,potimarron,butternut,navet,radis,betterave,haricots verts,persil,basilic,menthe,coriandre,aneth,gingembre,fenouil,celeri,raisin,fraise,kiwi,ananas,mangue"],
  ["Frais", "oeuf,lait,creme,beurre,yaourt,fromage,fromage blanc,mozzarella,parmesan,feta,emmental,chevre,mascarpone,ricotta,comte,tofu,pate brisee,pate feuilletee,pate a pizza"],
  ["Épicerie", "pates,riz,farine,sucre,semoule,lentilles corail,lentilles vertes,lentille,quinoa,boulgour,chocolat,flocons d avoine,pain,pain de mie,chapelure,levure chimique,miel,confiture,noix,amande,noisette,biscuit,cafe,the,cereale"],
  ["Épices et condiments", "huile,vinaigre,vinaigre balsamique,moutarde,sauce soja,curry,cumin,paprika,cannelle,thym,origan,sel,poivre,capres,ketchup,mayonnaise,bouillon,piment,curcuma,laurier,nuoc mam"],
  ["Boissons", "eau,vin blanc,vin rouge,vin,biere,jus,limonade,sirop"]].map(([r, l]) => [r, bag(l)]);
function rayon(n) {
  if (/surgel/.test(strip(n))) return "Surgelés";
  const t = tok(n);
  if (t.some(w => HAS.viande.has(w) || HAS.poisson.has(w))) return "Viandes et poissons";
  return RAY.find(([, s]) => t.some(w => s.has(w)))?.[0] || "Autre";
}

// Essentiels proposés quand le garde-manger est vide
const ESSENTIELS = [["Pâtes", 500, "g"], ["Riz", 1000, "g"], ["Farine", 1000, "g"], ["Sucre", 1000, "g"], ["Œufs", 6, "p"], ["Lait", 1000, "ml"], ["Beurre", 250, "g"], ["Crème", 200, "ml"], ["Emmental râpé", 200, "g"], ["Huile d'olive", 750, "ml"], ["Oignons", 4, "p"], ["Ail", 6, "p"], ["Carottes", 6, "p"], ["Pommes de terre", 1500, "g"], ["Citron", 2, "p"], ["Tomates concassées", 400, "g"], ["Pois chiches", 265, "g"], ["Lentilles corail", 500, "g"], ["Lait de coco", 400, "ml"], ["Thon en boîte", 140, "g"], ["Sauce soja", 150, "ml"], ["Moutarde", 200, "g"], ["Vinaigre", 500, "ml"], ["Curry", 40, "g"], ["Cumin", 40, "g"], ["Paprika", 40, "g"], ["Chocolat noir", 200, "g"], ["Petits pois surgelés", 450, "g"]];

// Dessin vu de dessus, composé avec les vrais ingrédients de la recette
const LOOK = {}; // mot -> [couleur, forme]
for (const [c, f, l] of [["#e5392b", "o", "tomate,poivron,tomates concassées,sauce tomate,fraise,radis"], ["#ff8a1f", "o", "carotte,patate douce,potimarron,butternut,orange,curry,lentilles corail"], ["#7db54a", "r", "courgette,concombre,poireau,citron vert"], ["#3f8f45", "l", "basilic,persil,epinard,salade,menthe,aneth,coriandre,brocoli,thym,haricots verts,avocat"], ["#fffaf0", "e", "oeuf"], ["#f4cf73", "s", "pates,nouille"], ["#fff4dc", "g", "riz,semoule,quinoa,boulgour"], ["#d9954f", "c", "poulet,dinde,tofu,gnocchi"], ["#8d4a30", "c", "boeuf,veau,agneau,steak,canard"], ["#ff8566", "c", "saumon,jambon,lardon,truite,porc,saucisse,bacon"], ["#ff9c7d", "m", "crevette"], ["#fff3c9", "c", "feta,mozzarella,fromage,chevre,emmental,parmesan,cabillaud"], ["#cfae8c", "o", "champignon,echalote"], ["#e6bd68", "d", "pois chiches,mais,noix,amande,noisette,flocons d avoine,cacahuete"], ["#9c2c33", "d", "haricots rouges,lentille,betterave"], ["#6aa84f", "d", "petits pois,capres,lentilles vertes"], ["#f3cd74", "c", "pommes de terre,pomme,ananas,mangue,pain"], ["#ffe27a", "o", "banane,citron"], ["#d58fa8", "r", "oignon"], ["#5a2a1d", "c", "chocolat"], ["#b9854f", "c", "thon"]]) for (const t of bag(l)) LOOK[t] = [c, f];
function dish(r, i = 0) {
  let h = 7; for (const c of r.t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => (h = (h * 1103515245 + 12345) >>> 0, (h >>> 8) / 16777216);
  const looks = [], seen = new Set();
  for (const x of r.ing) for (const t of tok(x[0])) if (LOOK[t] && !seen.has(t)) { seen.add(t); looks.push(LOOK[t]); }
  if (r.type === "dessert") for (let k = looks.length; k--;) if (looks[k][1] === "e") looks.splice(k, 1);
  if (!looks.length) looks.push(["#f3cd74", "c"]);
  const soup = r.type === "soupe", sweet = r.type === "dessert", pan = (r.mat || []).join().includes("platgratin"), tart = (r.mat || []).join().includes("mouletarte");
  const field = ["#ff9f45", "#ff9db5", "#e8394f", "#ffc46b", "#ffb9c8"][i % 5];
  const base = soup ? looks[0][0] : sweet ? (looks[0][0] === "#5a2a1d" ? "#7a3b28" : "#f0c48a") : tart || pan ? "#f6cf7e" : "#fff8ef";
  let o = `<rect width="120" height="120" fill="${field}"/>`;
  if (pan) o += `<rect x="13" y="25" width="100" height="78" rx="20" fill="#0002"/><rect x="10" y="20" width="100" height="78" rx="20" fill="#fff8f2"/><rect x="18" y="28" width="84" height="62" rx="13" fill="${base}"/>`;
  else o += `<circle cx="64" cy="66" r="48" fill="#0002"/><circle cx="60" cy="60" r="48" fill="${tart ? "#d89a4a" : "#fffdfa"}"${tart ? ' stroke="#d89a4a" stroke-width="5" stroke-dasharray="7 4"' : ""}/><circle cx="60" cy="60" r="${soup ? 40 : 38}" fill="${soup || tart || sweet ? base : "#fbe9dd"}"/>`;
  const n = soup ? 9 : 24;
  for (let k = 0; k < n; k++) {
    const [c, f] = looks[(soup ? k + 1 : k) % looks.length], a = k * 2.4 + rnd() * .5, d = Math.sqrt((k + .5) / n) * 33, x = +(60 + Math.cos(a) * d * (pan ? 1.12 : 1)).toFixed(1), y = +(60 + Math.sin(a) * d * (pan ? .78 : 1)).toFixed(1), rot = Math.round(rnd() * 360), T = `transform="translate(${x} ${y}) rotate(${rot})"`;
    o += f === "o" ? `<g ${T}><circle r="7" fill="${c}"/><circle r="4.2" fill="#fff" opacity=".22"/></g>`
      : f === "r" ? `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff6e6" stroke="${c}" stroke-width="3"/>`
      : f === "l" ? `<path ${T} d="M-9 0Q0-8 9 0Q0 8-9 0Z" fill="${c}"/>`
      : f === "e" ? `<g ${T}><path d="M-10 0C-11-9 2-12 8-6S11 9 1 10-9 7-10 0Z" fill="${c}" stroke="#0001"/><circle r="4.4" fill="#ffb01f"/></g>`
      : f === "s" ? `<path ${T} d="M-16 0Q-8-10 0 0T16 0M-14 5Q-6-5 2 5T16 6" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`
      : f === "g" ? `<g ${T} fill="${c}" stroke="#e8cf9f" stroke-width=".6"><ellipse cx="-5" rx="4" ry="1.8"/><ellipse cx="3" cy="4" rx="4" ry="1.8"/><ellipse cx="3" cy="-4" rx="4" ry="1.8"/></g>`
      : f === "d" ? `<g fill="${c}"><circle cx="${x}" cy="${y}" r="3.6"/><circle cx="${x + 5}" cy="${y + 4}" r="3.2"/></g>`
      : f === "m" ? `<path ${T} d="M-6 5A8 8 0 1 1 7 4" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`
      : `<g ${T}><rect x="-7" y="-5.5" width="14" height="11" rx="3.5" fill="${c}"/><rect x="-7" y="-5.5" width="14" height="4" rx="2" fill="#fff" opacity=".2"/></g>`;
  }
  return `<svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${o}</svg>`;
}

// Lecture d'une phrase dictée, sans Claude : « trois carottes 500 grammes de riz et un litre de lait »
// Renvoie { l: [{act,nom,q,u}], sur } ; sur = assez clair pour se passer de Claude.
const MOTN = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, cinquante: 50, cent: 100 };
const UDIT = { g: ["g", 1], gr: ["g", 1], gramme: ["g", 1], kg: ["g", 1000], kilo: ["g", 1000], kilogramme: ["g", 1000], livre: ["g", 500], l: ["ml", 1], litre: ["ml", 1000], cl: ["ml", 10], centilitre: ["ml", 10], ml: ["ml", 1], millilitre: ["ml", 1] };
UDIT.l = ["ml", 1000];
function ecoute(txt) {
  const U = "kilogrammes?|kilos?|kg|grammes?|gr|g|livres?|centilitres?|millilitres?|litres?|cl|ml|l";
  // Une ligne = un produit ; « Carottes : 215 g » et « oignons x3 » sont remis dans l'ordre
  const lignes = txt.toLowerCase().replace(/[’`]/g, "'").split(/\n+/).map(x => x.replace(/^[\s\-–•*]+/, "").replace(/\s+/g, " ").trim()).filter(Boolean)
    .map(x => { const m = x.match(new RegExp(`^([^\\d,;]+?)(?: ?[:(–-] ?| x ?| )(\\d+(?:[.,]\\d+)?) ?(${U})?\\)?$`)); return m && !/(?:^| )(?:on|j'ai|et|avec)(?: |$)/.test(m[1]) ? `${m[2]} ${m[3] || ""} ${m[1]}`.replace(/ +/g, " ") : x; });
  let s = " " + lignes.join(" ; ") + " ";
  s = s.replace(/ (deux|trois|quatre|cinq|six|sept|huit|neuf) cents? /g, (m, a) => ` ${MOTN[a] * 100} `).replace(/ une? (demi|quart)/g, " $1").replace(/ demi[- ]?(litre|livre|kilo)/g, " 0.5 $1").replace(/ quart de (litre|kilo)/g, " 0.25 $1").replace(/ (?:une )?demi-douzaine (?:de |d')/g, " 6 ").replace(/ (?:une )?douzaine (?:de |d')/g, " 12 ");
  s = s.replace(/(^|[ ,.;'])([a-z]+)(?=[ ,.;])/g, (m, a, b) => b in MOTN ? a + MOTN[b] : m);
  s = s.replace(/(\d),(\d)/g, "$1.$2").replace(new RegExp(`(\\d+) (kilo|litre|livre)s? et demie?`, "g"), (m, n, k) => `${+n + .5} ${k}`);
  s = s.replace(new RegExp(`(\\d+) [a-zéèêîï]+ (?:de |d')(\\d+(?:\\.\\d+)?) ?(${U})(?= )`, "g"), (m, n, q, k) => `${n * q} ${k}`); // 2 boîtes de 400 g
  let act = "ajouter", plat = false; const l = [];
  const seg = s.replace(/(\d) (?=\d)/g, "$1 | ").replace(/([^\d.| ]) (?=\d)/g, "$1 | ").split(/[|,;\n]|\.(?!\d)| et | puis | avec | plus | des | du /);
  for (let x of seg) {
    if (/cuisin|mang|utilis|jet|fini|retir|enlev|consomm|prépar| fait /.test(" " + x + " ")) { act = "retirer"; plat = true; }
    else if (/achet|ajout|rang| pris |ramen/.test(" " + x + " ")) act = "ajouter";
    x = x.trim().replace(/^(?:alors|donc|bon|euh|voilà|aussi|on|nous|j'|je|ai|a|avons|y|il|reste|encore)(?= |$)/g, "").trim();
    for (let k = 0; k < 8; k++) x = x.replace(/^(?:alors|donc|bon|ben|euh|voilà|aussi|ensuite|on|nous|j'ai|je|ai|a|avons|il|y|reste|encore|acheté|achetés|acheter|ajoute|ajouter|ajouté|rajoute|rajouter|pris|ramené|utilisé|mangé|fini|jeté|retire|retirer|enlève|enlever|consommé)(?= |$)/, "").trim();
    const m = x.match(new RegExp(`^(\\d+(?:\\.\\d+)?)? ?(?:(${U})(?= |$))? ?(?:de la |de l'|de |d'|du |des |la |le |les |l')?(.*)$`));
    if (!m) continue;
    let nom = m[3].replace(/^(?:boîtes?|boites?|paquets?|sachets?|pots?|bouteilles?|briques?|barquettes?|bottes?|plaquettes?|gousses?|tranches?|têtes?) (?:de |d')/, "").replace(/ (?:aussi|voilà|euh|s'il te plaît|au garde-manger|dans le garde-manger)$/, "").trim();
    if (!nom || /^\d/.test(nom) || /cuisin|prépar|^fait/.test(nom) || basique(nom)) continue;
    const k = m[2] && (UDIT[m[2]] || UDIT[m[2].replace(/s$/, "")]);
    l.push({ act, nom: nom[0].toUpperCase() + nom.slice(1), q: m[1] ? r2(m[1] * (k ? k[1] : 1)) : null, u: k ? k[0] : "p" });
  }
  return { l, sur: l.length > 0 && !plat && l.every(o => (lignes.length > 1 || rayon(o.nom) !== "Autre") && tok(o.nom).filter(t => HAS.viande.has(t) || HAS.poisson.has(t) || RAY.some(r => r[1].has(t))).length < 2 && o.nom.split(" ").length <= 5) };
}
