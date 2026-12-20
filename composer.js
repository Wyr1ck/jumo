// Compose des recettes uniquement avec le stock : les quantités ne dépassent jamais ce qu'il y a.
// st : produits autorisés, les plus urgents d'abord ; p : nombre de personnes.
const VSOUPE = bag("poireau,carotte,pommes de terre,courgette,potimarron,butternut,tomate,tomates concassées,navet,chou fleur,brocoli,petits pois,patate douce,champignon,celeri,epinard,fenouil,panais,chou,lentilles corail");
const VPOELE = bag("poireau,carotte,courgette,poivron,aubergine,champignon,brocoli,petits pois,tomate,tomates concassées,epinard,haricots verts,chou,fenouil,patate douce");
const VCRU = bag("tomate,concombre,salade,avocat,betterave,poivron,radis,mais,pois chiches,feta,mozzarella");
const PROT = bag("poulet,dinde,lardon,jambon,tofu,thon,pois chiches,saumon,boeuf,saucisse,crevette,haricots rouges,chorizo");
const FROM = bag("emmental,parmesan,feta,mozzarella,chevre,comte,fromage");
function composer(st, p) {
  const tout = st.filter(i => i.qty > 0);
  if (tout.length < 2) return []; // un seul aliment ne fait pas une recette
  // Produits à ne pas cuisiner tels quels : fécules, légumes secs, plats préparés, riz et pâtes à usage précis
  st = st.filter(i => i.qty > 0 && !/fecule|maizena|\bsecs?\b|\bseches?\b|grille|\bfrits?\b|\bfrites?\b|dessert|risotto|lasagne|ratatouille|cassoulet|\bsauce\b|soupe|farine|chips/.test(strip(i.nom)));
  const uniq = (l, set) => { const vu = new Set(); return l.filter(i => { const t = tok(i.nom).find(x => set.has(x)); return !vu.has(t) && vu.add(t); }); };
  const est = (i, set) => tok(i.nom).some(t => set.has(t)), un = l => { const s = bag(l); return st.find(i => est(i, s)); };
  const gr = i => conv(i.qty, i.unit, "g", i.nom) ?? 0, low = i => i.nom.toLowerCase().replace(/ en (conserve|boîte)$/, "");
  const liste = l => l.length < 2 ? l.map(low).join("") : l.slice(0, -1).map(low).join(", ") + " et " + low(l[l.length - 1]);
  const le = i => { const n = low(i), m = strip(n).split(" ")[0]; return (/[sx]$/.test(m) && !/^(mais|ananas|couscous|radis)$/.test(m) ? "les " : /^[aeiou]/.test(m) ? "l'" : /^(sauce|creme|polenta|ratatouille|chapelure|feta|mozzarella|carotte|courgette|tomate|patate|pomme|semoule|salade|betterave|dinde|noix|mache)$/.test(m) ? "la " : "le ") + n; };
  const les = l => l.length < 2 ? l.map(le).join("") : l.slice(0, -1).map(le).join(", ") + " et " + le(l[l.length - 1]);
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
  const base = `Faites fondre ${arom.length ? arom.map(a => le({ nom: a[0] })).join(" et ") + ", émincés," : "les premiers légumes"} 5 minutes dans un peu d'huile, sans coloration.`;
  const out = [], add = (id, t, tps, type, mat, ing, et) => out.push({ id: "auto-" + id, auto: 1, t, tps, p, type, mat, ing: ing.filter(Boolean), et: et.filter(Boolean) });

  const s = legumes(VSOUPE, 350 * p, 4), eau = ["Eau", 350 * p, "ml"];
  if (s.l.length && s.g >= 120 * p) {
    add("veloute", `Velouté ${liste(s.l)}`, 35, "soupe", ["plaques", "casserole|cocotte", "mixplong|blender|thermomix"], [...s.ing, ...arom, ...cube, creme && [...prend(creme, 25 * p), 1], eau, huile, sel, poivre],
      [base, `Ajoutez ${les(s.l)} en petits morceaux et remuez 2 minutes.`, `Versez l'eau${cube.length ? " et émiettez le bouillon. Salez peu, le bouillon l'est déjà" : ", salez"}. Laissez cuire 20 à 25 minutes à petits bouillons.`, "Quand un couteau traverse les légumes sans effort, mixez finement. Ajoutez de l'eau si c'est trop épais.", creme ? `Finissez avec ${le(creme)}, hors du feu. Poivrez.` : "Goûtez, poivrez et servez bien chaud."]);
    const fec = pates || riz;
    add("soupe", `Soupe paysanne ${liste(s.l)}`, 40, "soupe", ["plaques", "casserole|cocotte"], [...s.ing, ...arom, ...cube, fec && [...prend(fec, 30 * p), 1], ["Eau", 400 * p, "ml"], huile, sel, poivre],
      [`Coupez ${les(s.l)} en petits dés réguliers : on ne mixe pas cette soupe.`, base, `Ajoutez les légumes, l'eau${cube.length ? " et le bouillon" : ""}. Laissez mijoter 20 minutes.`, fec && `Pour une soupe plus complète, ajoutez une poignée de ${low(fec)} et poursuivez le temps de cuisson indiqué sur le paquet, en ajoutant un peu d'eau si besoin.`, "Écrasez quelques légumes contre la paroi pour lier le bouillon. Goûtez, salez, poivrez."]);
  }
  const v = legumes(VPOELE, 200 * p, 3), plus = prot && !v.l.includes(prot) ? prend(prot, 110 * p) : null;
  const boite = prot && /haricot|pois chiche|lentille/.test(strip(prot.nom)), cuitProt = plus && (/haricot|pois chiche|lentille/.test(strip(prot.nom)) ? `Égouttez et rincez ${le(prot)}, puis réchauffez-les avec le reste 3 minutes avant de servir.` : `Faites dorer ${le(prot)} à part jusqu'à cuisson complète, puis mélangez au moment de servir.`);
  if (pates && gr(pates) >= 60 * p && v.l.length) add("pates", `Pâtes ${liste(v.l)}`, 25, "plat", ["plaques", "casserole", "poele|wok|cocotte"], [prend(pates, 100 * p), ...v.ing, ...arom, plus, creme && [...prend(creme, 40 * p), 1], from && [...prend(from, 25 * p), 1], huile, sel, poivre],
    [base, `Ajoutez ${les(v.l)} en fines tranches. Couvrez et laissez fondre 12 à 15 minutes, avec un fond d'eau si ça accroche.`, "Cuisez les pâtes dans l'eau bien salée et gardez un verre d'eau de cuisson.", cuitProt, "Mélangez pâtes et légumes avec un peu d'eau de cuisson pour lier. Poivrez généreusement."]);
  if (riz && gr(riz) >= 50 * p && v.l.length) add("riz", `Riz pilaf ${liste(v.l)}`, 35, "plat", ["plaques", "casserole|cocotte"], [prend(riz, 75 * p), ...v.ing, ...arom, ...cube, plus, ["Eau", 170 * p, "ml"], huile, sel, poivre],
    [base, `Ajoutez ${les(v.l)} en petits dés et faites revenir 5 minutes.`, "Versez le riz et remuez 2 minutes, jusqu'à ce qu'il devienne brillant.", `Ajoutez l'eau${cube.length ? " et le bouillon" : ""}, couvrez et laissez cuire à feu doux le temps indiqué sur le paquet de riz. Rajoutez de l'eau s'il en manque.`, cuitProt, "Laissez reposer 5 minutes à couvert, puis égrainez à la fourchette."]);
  if (pdt && gr(pdt) >= 90 * p) { const a = v.l.filter(i => !/concasse/.test(strip(i.nom))).slice(0, 2); add("poelee", a.length ? `Poêlée pommes de terre, ${liste(a)}` : "Pommes de terre sautées", 35, "plat", ["plaques", "poele"], [prend(pdt, 250 * p), ...a.map(i => prend(i, 100 * p)), ...arom, plus, from && [...prend(from, 25 * p), 1], huile, sel, poivre],
    ["Coupez les pommes de terre en petits dés, rincez-les et séchez-les bien : c'est ce qui les rend croustillantes.", "Faites-les dorer 15 minutes dans l'huile, à feu moyen, en remuant peu.", a.length && `Ajoutez ${les(a)} en petits morceaux et poursuivez 10 minutes.`, arom.length && `Terminez avec ${arom.map(x => le({ nom: x[0] })).join(" et ")}, émincés, 5 minutes.`, cuitProt, "Salez à la fin et servez aussitôt."]); }
  if (oeuf && conv(oeuf.qty, oeuf.unit, "p", "oeuf") >= 2 * p) { const a = v.l.slice(0, 2); if (a.length || from || pdt) add("omelette", a.length ? `Omelette ${liste(a)}` : from ? `Omelette ${low(from)}` : "Omelette aux pommes de terre", 20, "plat", ["plaques", "poele"], [prend(oeuf, 130 * p), ...(a.length || from ? a.map(i => prend(i, 80 * p)) : [prend(pdt, 150 * p)]), arom[0], from && [...prend(from, 25 * p), a.length ? 1 : 0], huile, sel, poivre],
    ["Faites revenir la garniture en petits morceaux 10 minutes dans l'huile, jusqu'à ce qu'elle soit tendre.", "Battez les œufs rapidement, salez et poivrez.", "Versez sur la garniture et ramenez les bords vers le centre 2 à 3 minutes.", from && "Parsemez de fromage, pliez et servez."]); }
  const c = uniq(st.filter(i => est(i, VCRU) && !/concasse|pelee|conserve de tomate/.test(strip(i.nom))), VCRU).slice(0, 4);
  if (c.length > 1) add("salade", `Salade ${liste(c)}`, 15, "salade", [], [...c.map(i => prend(i, 90 * p)), oignon && [...prend(oignon, 20 * p), 1], ["Huile d'olive", 15 * p, "ml"], sel, poivre],
    [`Coupez ${les(c)} en bouchées.`, "Assaisonnez avec l'huile, le sel, le poivre et, si vous en avez, un trait de citron ou de vinaigre.", "Laissez reposer 5 minutes avant de servir."]);
  // Plats de placard, chacun seulement si ses produits clés sont là en quantité suffisante
  const trouve = (re, g = 0, non) => tout.find(i => re.test(strip(i.nom)) && !(non && non.test(strip(i.nom))) && (i.unit === "p" ? i.qty >= 1 : i.qty >= g * p));
  const sec = /\bsec(s|hes)?\b|grille|fecule/, sauce = trouve(/sauce tomate|coulis|passata/, 60) || trouve(/tomates? (concassee|pelee)/, 80), grains = trouve(/noix|amande|graine|noisette|pignon|cajou/, 10, /coco|muscade/);
  const conserve = trouve(/haricots? (rouge|blanc)|pois chiche|flageolet|lentille/, 60, /\bsec(s|hes)?\b|grille|lentilles? (verte|corail|blonde|noire)/), noix = trouve(/^(noix|amande|noisette|pecan)/, 10, /coco|muscade/) || grains, frits = trouve(/oignons? frit/), sucre = trouve(/sucre/, 15), lait = trouve(/^lait\b(?!.*coco)|boisson/, 200);
  const plein = s => s && s.unit !== "p", ar = arom.map(x => le({ nom: x[0] })).join(" et ") || "un peu d'huile", revenir = arom.length ? `Faites revenir ${ar}, émincés, 5 minutes dans l'huile.` : "Faites chauffer l'huile dans une poêle ou une casserole.";
  const paquet = "le temps indiqué sur le paquet", lv = v.l.slice(0, 2), frais = v.l.filter(i => !/concasse/.test(strip(i.nom))).slice(0, 2), lg = (l, g) => l.map(i => prend(i, g * p));
  const ris = trouve(/risotto|arborio|carnaroli/, 70);
  if (ris && (frais.length || from)) add("risotto", `Risotto ${frais.length ? liste(frais) : "au " + low(from)}`, 35, "plat", ["plaques", "casserole|cocotte|poele"], [prend(ris, 80 * p), ...lg(frais, 100), ...arom, ...cube, creme && prend(creme, 30 * p), from && [...prend(from, 25 * p), 1], grains && [...prend(grains, 12 * p), 1], ["Eau", 320 * p, "ml"], huile, sel, poivre],
    [`Faites chauffer l'eau${cube.length ? " avec le bouillon" : ""} et gardez-la frémissante.`, revenir, frais.length && `Ajoutez ${les(frais)} en petits morceaux et laissez fondre 8 minutes.`, "Ajoutez le riz et remuez 2 minutes, jusqu'à ce qu'il soit brillant.", "Versez le liquide louche par louche, en attendant qu'il soit absorbé à chaque fois, environ 18 minutes.", creme ? `Hors du feu, mélangez avec ${le(creme)}. Poivrez et servez aussitôt.` : "Hors du feu, remuez vivement, poivrez et servez aussitôt."]);
  if (pates && gr(pates) >= 80 * p && sauce) {
    const poisson = trouve(/sardine|thon|maquereau|anchois/, 30), chap = trouve(/chapelure/, 10) || from;
    add("tomate", `Pâtes à la tomate${poisson ? " et " + low(poisson) : ""}`, 20, "plat", ["plaques", "casserole"], [prend(pates, 100 * p), prend(sauce, 130 * p), poisson && prend(poisson, 60 * p), ...arom, from && [...prend(from, 25 * p), 1], huile, sel, poivre],
      [revenir, `Versez ${le(sauce)} et laissez mijoter 10 minutes à feu doux.`, poisson && `Ajoutez ${le(poisson)}, en morceaux, et réchauffez 2 minutes.`, `Cuisez les pâtes ${paquet} dans l'eau salée.`, "Mélangez les pâtes à la sauce avec un peu d'eau de cuisson. Poivrez."]);
    const rata = trouve(/ratatouille/, 100);
    if (chap) add("gratin", `Gratin de pâtes ${rata ? "à la ratatouille" : "à la tomate"}`, 40, "plat", ["plaques", "four", "casserole"], [prend(pates, 90 * p), prend(rata || sauce, (rata ? 200 : 150) * p), ail && prend(ail, 5 * p), creme && [...prend(creme, 40 * p), 1], prend(chap, 15 * p), huile, sel, poivre],
      ["Préchauffez le four à 200 °C.", "Cuisez les pâtes 2 minutes de moins que le temps indiqué, puis égouttez-les.", `Mélangez-les avec ${le(rata || sauce)}. Salez peu et poivrez.`, `Versez dans un plat allant au four, couvrez de ${low(chap)} et d'un filet d'huile.`, "Enfournez 20 minutes, jusqu'à ce que le dessus soit doré."]);
  }
  const hr = trouve(/haricots? rouge/, 80, sec), hb = trouve(/haricots? blanc|flageolet/, 100, sec);
  if (hr && sauce) add("chili", `Chili de haricots rouges${riz ? " et riz" : ""}`, 35, "plat", ["plaques", "casserole|cocotte"], [prend(hr, 130 * p), prend(sauce, 150 * p), ...arom, riz && prend(riz, 70 * p), huile, sel, poivre],
    [revenir, `Versez ${le(sauce)} et ${le(hr)}, égouttés et rincés.`, "Laissez mijoter 20 minutes à feu doux. Ajoutez du cumin, du paprika ou du piment si vous en avez.", riz && `Pendant ce temps, cuisez le riz ${paquet}.`, "Goûtez, salez et servez bien chaud."]);
  if (hb && sauce) add("haricots", `${hb.nom} mijotés à la tomate`, 30, "plat", ["plaques", "casserole|cocotte"], [prend(hb, 200 * p), prend(sauce, 130 * p), ...arom, ...lg(frais.slice(0, 1), 80), huile, sel, poivre],
    [revenir, frais.length && `Ajoutez ${le(frais[0])} en petits dés et laissez fondre 8 minutes.`, `Versez ${le(sauce)} et ${le(hb)}, égouttés et rincés.`, "Laissez mijoter 15 minutes à feu doux. Poivrez et servez."]);
  if (plein(conserve) && frais.length) add("soupeleg", `Soupe ${low(conserve)}, ${liste(frais)}`, 35, "soupe", ["plaques", "casserole|cocotte"], [prend(conserve, 120 * p), ...lg(frais, 120), ...arom, ...cube, grains && [...prend(grains, 10 * p), 1], ["Eau", 400 * p, "ml"], huile, sel, poivre],
    [revenir, `Ajoutez ${les(frais)} en petits dés et remuez 3 minutes.`, `Versez l'eau${cube.length ? " et le bouillon" : ""}. Laissez cuire 20 minutes.`, `Ajoutez ${le(conserve)}, égouttés et rincés, et poursuivez 5 minutes.`, "Mixez une partie seulement pour lier la soupe, ou servez-la telle quelle. Poivrez."]);
  const cer = trouve(/quinoa|boulgour|semoule|couscous|epeautre|\bble\b|sarrasin/, 50, /farine|galette/);
  if (cer && (plein(conserve) || c.length)) { const g = plein(conserve) ? conserve : c[0], cru = c.find(i => i !== g && !/pois chiche/.test(strip(i.nom))); add("cereales", `Salade de ${low(cer)} et ${low(g)}`, 25, "salade", ["plaques", "casserole"], [prend(cer, 70 * p), prend(g, 110 * p), cru && prend(cru, 80 * p), grains && prend(grains, 15 * p), oignon && [...prend(oignon, 20 * p), 1], ["Huile d'olive", 15 * p, "ml"], sel, poivre],
    [`Cuisez ${le(cer)} ${paquet}, égouttez et laissez tiédir.`, `Ajoutez ${le(g)}${conserve === g ? ", égouttés et rincés" : " en bouchées"}${cru ? `, puis ${low(cru)} en petits morceaux` : ""}.`, grains && `Faites dorer ${le(grains)} 3 minutes à sec dans une poêle et parsemez-en la salade.`, "Assaisonnez avec l'huile, le sel, le poivre et un trait de citron ou de vinaigre si vous en avez."]); }
  const soja = trouve(/sauce soja/), nou = trouve(/udon|ramen|soba|nouille|vermicelle/, 70);
  if (nou && frais.length) add("nouilles", `${nou.nom} sautées ${liste(frais)}`, 20, "plat", ["plaques", "poele|wok"], [prend(nou, 110 * p), ...lg(frais, 100), ...arom, boite ? null : plus, soja && prend(soja, 15 * p), oeuf && [...prend(oeuf, 60 * p), 1], frits && [...prend(frits, 8 * p), 1], huile, poivre],
    [`Cuisez les nouilles ${paquet}, égouttez-les et rincez-les à l'eau froide.`, `Faites sauter ${les(frais)}, en fins bâtonnets, 8 minutes à feu vif.`, arom.length && `Ajoutez ${ar}, émincés, 2 minutes.`, !boite && cuitProt, `Ajoutez les nouilles${soja ? " et la sauce soja" : ""}, puis faites sauter 2 minutes. Goûtez avant de saler.`]);
  const fraiche = trouve(/spatzle|tortellini|ravioli|gnocchi|cappelletti/, 45);
  if (fraiche && creme) { const o = frits || oignon; add("creme", `${fraiche.nom} à la crème`, 15, "plat", ["plaques", "casserole"], [prend(fraiche, 130 * p), prend(creme, 50 * p), o && prend(o, 15 * p), from && [...prend(from, 25 * p), 1], poivre, sel],
    [`Cuisez ${le(fraiche)} ${paquet}, puis égouttez en gardant un peu d'eau de cuisson.`, o && o !== frits && "Pendant ce temps, faites dorer l'oignon émincé 8 minutes.", `Réchauffez doucement ${le(creme)} avec 2 cuillères d'eau de cuisson.`, `Mélangez, poivrez${o === frits && frits ? " et parsemez d'oignons frits" : ""}.`]); }
  const pol = trouve(/polenta/, 50);
  if (pol && (sauce || lv.length)) add("polenta", `Polenta crémeuse ${sauce ? "à la tomate" : liste(lv)}`, 25, "plat", ["plaques", "casserole"], [prend(pol, 60 * p), sauce ? prend(sauce, 130 * p) : null, ...(sauce ? [] : lg(lv, 120)), ...arom, creme && prend(creme, 30 * p), from && [...prend(from, 20 * p), 1], ["Eau", 280 * p, "ml"], huile, sel, poivre],
    [revenir, sauce ? `Versez ${le(sauce)} et laissez mijoter 10 minutes.` : `Ajoutez ${les(lv)} en petits morceaux et laissez fondre 12 minutes.`, `Portez l'eau salée à ébullition. Versez la polenta en pluie sans cesser de fouetter, puis cuisez ${paquet}.`, creme && `Mélangez avec ${le(creme)} hors du feu.`, "Servez la polenta nappée de sa garniture."]);
  const rd = trouve(/riz (rond|dessert|au lait)/, 35);
  if (rd && sucre && (lait || creme)) add("rizlait", lait ? "Riz au lait maison" : "Riz crémeux sucré", 45, "dessert", ["plaques", "casserole"], [prend(rd, 45 * p), lait ? prend(lait, 300 * p) : ["Eau", 250 * p, "ml"], !lait && prend(creme, 50 * p), prend(sucre, 20 * p), noix && [...prend(noix, 12 * p), 1]],
    ["Rincez le riz à l'eau froide.", `Cuisez-le à feu très doux dans ${lait ? "le lait" : "l'eau"} 30 à 35 minutes, en remuant souvent.`, `Ajoutez le sucre${lait ? "" : " et la crème"} en fin de cuisson et mélangez 2 minutes.`, noix && `Servez avec ${le(noix)}, concassées et dorées à sec.`]);
  const avo = trouve(/flocons? d.avoine/, 40);
  if (avo && noix && sucre) add("granola", "Granola croquant maison", 30, "dessert", ["four", "plaque"], [prend(avo, 60 * p), prend(noix, 25 * p), prend(sucre, 12 * p), ["Huile", 10 * p, "ml"], sel],
    ["Préchauffez le four à 160 °C.", `Mélangez ${low(avo)}, ${low(noix)} concassées, le sucre, une pincée de sel et l'huile. Ajoutez une cuillère d'eau.`, "Étalez sur une plaque et enfournez 20 minutes, en remuant à mi-cuisson.", "Laissez refroidir : le granola devient croquant en séchant."]);
  return out;
}
