// Compose des recettes uniquement avec le stock : les quantités ne dépassent jamais ce qu'il y a.
// st : produits autorisés, les plus urgents d'abord ; p : nombre de personnes.
const VSOUPE = bag("poireau,carotte,pommes de terre,courgette,potimarron,butternut,tomate,tomates concassées,navet,chou fleur,brocoli,petits pois,patate douce,champignon,celeri,epinard,fenouil,panais,chou,lentilles corail");
const VPOELE = bag("poireau,carotte,courgette,poivron,aubergine,champignon,brocoli,petits pois,tomate,tomates concassées,epinard,haricots verts,chou,fenouil,patate douce");
const VCRU = bag("tomate,concombre,salade,avocat,betterave,poivron,radis,mais,pois chiches,feta,mozzarella");
const PROT = bag("poulet,dinde,lardon,jambon,tofu,thon,pois chiches,saumon,boeuf,saucisse,crevette,haricots rouges,chorizo");
const FROM = bag("emmental,parmesan,feta,mozzarella,chevre,comte,fromage");
function composer(st, p) {
  // Produits à ne pas cuisiner tels quels : fécules, légumes secs, plats préparés, riz et pâtes à usage précis
  st = st.filter(i => i.qty > 0 && !/fecule|maizena|\bsecs?\b|\bseches?\b|grille|\bfrits?\b|\bfrites?\b|dessert|risotto|lasagne|ratatouille|cassoulet|\bsauce\b|soupe|farine|chips/.test(strip(i.nom)));
  const uniq = (l, set) => { const vu = new Set(); return l.filter(i => { const t = tok(i.nom).find(x => set.has(x)); return !vu.has(t) && vu.add(t); }); };
  const est = (i, set) => tok(i.nom).some(t => set.has(t)), un = l => { const s = bag(l); return st.find(i => est(i, s)); };
  const gr = i => conv(i.qty, i.unit, "g", i.nom) ?? 0, low = i => i.nom.toLowerCase().replace(/ en (conserve|boîte)$/, "");
  const liste = l => l.length < 2 ? l.map(low).join("") : l.slice(0, -1).map(low).join(", ") + " et " + low(l[l.length - 1]);
  const prend = (i, g) => { // g grammes voulus, dans l'unité du produit et sans dépasser le stock
    if (i.unit !== "p") return [i.nom, Math.round(Math.min(i.qty, g)), i.unit];
    const n = conv(g, "g", "p", i.nom); return [i.nom, Math.min(i.qty, n == null ? 1 : Math.max(.5, Math.round(n * 2) / 2)), "p"];
  };
  const legumes = (set, tot, max) => { const l = uniq(st.filter(i => est(i, set) && gr(i) >= 60), set).slice(0, max); return { l, g: l.reduce((s, i) => s + Math.min(gr(i), tot), 0), ing: l.map(i => prend(i, tot / l.length)) }; };
  const oignon = un("oignon,echalote"), ail = un("ail"), bouillon = un("bouillon"), creme = un("creme,lait de coco"), from = st.find(i => est(i, FROM)), prot = st.find(i => est(i, PROT));
  const assez = (l, g) => { const s = bag(l), x = st.filter(i => est(i, s)); return x.find(i => gr(i) >= g * p) || x[0]; };
  const pates = assez("pates", 100), riz = assez("riz", 75), pdt = un("pommes de terre"), oeuf = un("oeuf");
  const huile = ["Huile d'olive", 15, "ml"], sel = ["Sel", 0, "g"], poivre = ["Poivre", 0, "g"];
  const arom = [oignon && prend(oignon, 60 * p), ail && (ail.unit === "p" ? [ail.nom, Math.min(ail.qty, p), "p"] : prend(ail, 5 * p))].filter(Boolean);
  const cube = bouillon ? [bouillon.unit === "p" ? [bouillon.nom, 1, "p"] : prend(bouillon, 10)] : [];
  const base = `Faites fondre ${arom.length ? arom.map(a => a[0].toLowerCase()).join(" et ") + ", émincés," : "les premiers légumes"} 5 minutes dans un peu d'huile, sans coloration.`;
  const out = [], add = (id, t, tps, type, mat, ing, et) => out.push({ id: "auto-" + id, auto: 1, t, tps, p, type, mat, ing: ing.filter(Boolean), et: et.filter(Boolean) });

  const s = legumes(VSOUPE, 350 * p, 4), eau = ["Eau", 350 * p, "ml"];
  if (s.l.length && s.g >= 120 * p) {
    add("veloute", `Velouté ${liste(s.l)}`, 35, "soupe", ["plaques", "casserole|cocotte", "mixplong|blender|thermomix"], [...s.ing, ...arom, ...cube, creme && [...prend(creme, 25 * p), 1], eau, huile, sel, poivre],
      [base, `Ajoutez ${liste(s.l)} en petits morceaux et remuez 2 minutes.`, `Versez l'eau${cube.length ? " et émiettez le bouillon. Salez peu, le bouillon l'est déjà" : ", salez"}. Laissez cuire 20 à 25 minutes à petits bouillons.`, "Quand un couteau traverse les légumes sans effort, mixez finement. Ajoutez de l'eau si c'est trop épais.", creme ? `Finissez avec ${low(creme)}, hors du feu. Poivrez.` : "Goûtez, poivrez et servez bien chaud."]);
    const fec = pates || riz;
    add("soupe", `Soupe paysanne ${liste(s.l)}`, 40, "soupe", ["plaques", "casserole|cocotte"], [...s.ing, ...arom, ...cube, fec && [...prend(fec, 30 * p), 1], ["Eau", 400 * p, "ml"], huile, sel, poivre],
      [`Coupez ${liste(s.l)} en petits dés réguliers : on ne mixe pas cette soupe.`, base, `Ajoutez les légumes, l'eau${cube.length ? " et le bouillon" : ""}. Laissez mijoter 20 minutes.`, fec && `Pour une soupe plus complète, ajoutez une poignée de ${low(fec)} et poursuivez le temps de cuisson indiqué sur le paquet, en ajoutant un peu d'eau si besoin.`, "Écrasez quelques légumes contre la paroi pour lier le bouillon. Goûtez, salez, poivrez."]);
  }
  const v = legumes(VPOELE, 200 * p, 3), plus = prot && !v.l.includes(prot) ? prend(prot, 110 * p) : null;
  const cuitProt = plus && `Faites dorer ${low(prot)} à part jusqu'à cuisson complète, puis mélangez au moment de servir.`;
  if (pates && gr(pates) >= 60 * p && v.l.length) add("pates", `Pâtes ${liste(v.l)}`, 25, "plat", ["plaques", "casserole", "poele|wok|cocotte"], [prend(pates, 100 * p), ...v.ing, ...arom, plus, creme && [...prend(creme, 40 * p), 1], from && [...prend(from, 25 * p), 1], huile, sel, poivre],
    [base, `Ajoutez ${liste(v.l)} en fines tranches. Couvrez et laissez fondre 12 à 15 minutes, avec un fond d'eau si ça accroche.`, "Cuisez les pâtes dans l'eau bien salée et gardez un verre d'eau de cuisson.", cuitProt, "Mélangez pâtes et légumes avec un peu d'eau de cuisson pour lier. Poivrez généreusement."]);
  if (riz && gr(riz) >= 50 * p && v.l.length) add("riz", `Riz pilaf ${liste(v.l)}`, 35, "plat", ["plaques", "casserole|cocotte"], [prend(riz, 75 * p), ...v.ing, ...arom, ...cube, plus, ["Eau", 170 * p, "ml"], huile, sel, poivre],
    [base, `Ajoutez ${liste(v.l)} en petits dés et faites revenir 5 minutes.`, "Versez le riz et remuez 2 minutes, jusqu'à ce qu'il devienne brillant.", `Ajoutez l'eau${cube.length ? " et le bouillon" : ""}, couvrez et laissez cuire à feu doux le temps indiqué sur le paquet de riz. Rajoutez de l'eau s'il en manque.`, cuitProt, "Laissez reposer 5 minutes à couvert, puis égrainez à la fourchette."]);
  if (pdt && gr(pdt) >= 90 * p) { const a = v.l.filter(i => !/concasse/.test(strip(i.nom))).slice(0, 2); add("poelee", a.length ? `Poêlée pommes de terre, ${liste(a)}` : "Pommes de terre sautées", 35, "plat", ["plaques", "poele"], [prend(pdt, 250 * p), ...a.map(i => prend(i, 100 * p)), ...arom, plus, from && [...prend(from, 25 * p), 1], huile, sel, poivre],
    ["Coupez les pommes de terre en petits dés, rincez-les et séchez-les bien : c'est ce qui les rend croustillantes.", "Faites-les dorer 15 minutes dans l'huile, à feu moyen, en remuant peu.", a.length && `Ajoutez ${liste(a)} en petits morceaux et poursuivez 10 minutes.`, arom.length && `Terminez avec ${arom.map(x => x[0].toLowerCase()).join(" et ")}, émincés, 5 minutes.`, cuitProt, "Salez à la fin et servez aussitôt."]); }
  if (oeuf && conv(oeuf.qty, oeuf.unit, "p", "oeuf") >= 2 * p) { const a = v.l.slice(0, 2); if (a.length || from || pdt) add("omelette", a.length ? `Omelette ${liste(a)}` : from ? `Omelette ${low(from)}` : "Omelette aux pommes de terre", 20, "plat", ["plaques", "poele"], [prend(oeuf, 130 * p), ...(a.length || from ? a.map(i => prend(i, 80 * p)) : [prend(pdt, 150 * p)]), arom[0], from && [...prend(from, 25 * p), a.length ? 1 : 0], huile, sel, poivre],
    ["Faites revenir la garniture en petits morceaux 10 minutes dans l'huile, jusqu'à ce qu'elle soit tendre.", "Battez les œufs rapidement, salez et poivrez.", "Versez sur la garniture et ramenez les bords vers le centre 2 à 3 minutes.", from && "Parsemez de fromage, pliez et servez."]); }
  const c = uniq(st.filter(i => est(i, VCRU) && !/concasse|pelee|conserve de tomate/.test(strip(i.nom))), VCRU).slice(0, 4);
  if (c.length > 1) add("salade", `Salade ${liste(c)}`, 15, "salade", [], [...c.map(i => prend(i, 90 * p)), oignon && [...prend(oignon, 20 * p), 1], ["Huile d'olive", 15 * p, "ml"], sel, poivre],
    [`Coupez ${liste(c)} en bouchées.`, "Assaisonnez avec l'huile, le sel, le poivre et, si vous en avez, un trait de citron ou de vinaigre.", "Laissez reposer 5 minutes avant de servir."]);
  return out;
}
