// Planète Pétanque — les dates du comité (table dates_comite) : leurs types, libellés et titres.
// Un seul fichier, lu par le site (admin : <script src="/dates-comite.js">, objet global DatesComite)
// et par l'application (require depuis clubCalculs.js, club.js, App.js). Testé par scripts/dates-comite.test.js.
(function (racine) {
  // [symbole, nom] de chaque type de date.
  var TYPES = { equipes: ['👥', 'Championnat par équipes'], coupe: ['🏆', 'Coupe'], format: ['🎯', 'Championnat par format'], officiel: ['★', 'Officiel'] };
  var FORMATS = { tete: 'Tête-à-tête', doublette: 'Doublette', triplette: 'Triplette', tir: 'Tir de précision' };
  var AGES = { senior: 'Senior', veteran: 'Vétéran', jeune: 'Jeune' };
  var GENRES = { masculin: 'Masculin', feminin: 'Féminin', mixte: 'Mixte' };
  var PHASES = { qualification: 'Qualification', finale: 'Phase finale' };
  var DEROULEMENTS = { abc: 'A-B-C', ab: 'A-B', quatre: '4 parties' };
  var NIVEAUX = { departemental: 'Départemental', regional: 'Régional', national: 'National' };

  // Le type d'une date : celui saisi, sinon (anciennes dates) une coupe si le nom commence par « Coupe ».
  function type(d) { return (d && d.type) || (/^coupe/i.test((d && d.competition) || '') ? 'coupe' : 'equipes'); }
  // Sa famille dans les calendriers : les officiels à part, le reste dans « Comité ».
  function famille(d) { return type(d) === 'officiel' ? 'officiel' : 'comite'; }
  function symbole(d) { return TYPES[type(d)][0]; }

  // « Doublette · Promotion · Vétéran · Féminin » ; motPromotion : le mot dans la langue de l'écran.
  function categorie(d, motPromotion) {
    d = d || {};
    return [FORMATS[d.format], d.promotion ? (motPromotion || 'Promotion') : null, AGES[d.age], GENRES[d.genre]].filter(Boolean).join(' · ');
  }

  // Le nom d'un championnat par format ou d'un officiel, construit depuis ses cases.
  function nomConstruit(t, format, age, genre, promotion) {
    return [t === 'officiel' ? 'Officiel' : 'Championnat', FORMATS[format], promotion ? 'Promotion' : null, AGES[age], GENRES[genre]].filter(Boolean).join(' ');
  }

  // Titre long (liste, survol) ou court (étiquette du mois), précédé du symbole du type.
  function titre(d, court) {
    var t = type(d), morceaux = [], nom = d.competition || '';
    if (court && t === 'format') nom = nom.replace(/^Championnat\b/, 'Ch.');
    morceaux.push(nom);
    if (t === 'format' && d.phase) morceaux.push(court ? (d.phase === 'finale' ? 'Finale' : 'Qualif') : PHASES[d.phase]);
    if (t === 'officiel' && d.deroulement) morceaux.push(DEROULEMENTS[d.deroulement]);
    if (d.detail) morceaux.push(d.detail);
    if (d.niveau && d.niveau !== 'departemental') morceaux.push(NIVEAUX[d.niveau]);
    return TYPES[t][0] + ' ' + morceaux.join(' · ');
  }

  // Le filtre Supabase (.or) des dates visibles par un club : son département, sa région, le national.
  function filtreNiveaux(departement, region) {
    var f = ['and(niveau.eq.departemental,departement.eq.' + departement + ')', 'niveau.eq.national'];
    if (region) f.push('and(niveau.eq.regional,region.eq."' + String(region).replace(/"/g, '') + '")');
    return f.join(',');
  }

  var api = {
    TYPES: TYPES, FORMATS: FORMATS, AGES: AGES, GENRES: GENRES, PHASES: PHASES, DEROULEMENTS: DEROULEMENTS, NIVEAUX: NIVEAUX,
    type: type, famille: famille, symbole: symbole, categorie: categorie, nomConstruit: nomConstruit, titre: titre, filtreNiveaux: filtreNiveaux,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.DatesComite = api;
})(this);
