// Planète Pétanque — les équipes et les dates d'absence du sondage de réinscription.
// Une seule liste, lue par le questionnaire en ligne (/sondage) et par l'admin (vérification au bureau).
// Une absence s'enregistre sous la forme « compétition|libellé de la date », par exemple « cdf|Dimanche 21 février · 1er tour ».
(function (racine) {
  // [code, nom complet, abrégé]. L'ordre est celui de l'écran.
  var EQUIPES = [
    ['openfem', 'Championnat Open / Féminine', 'Open'],
    ['cdf', 'Coupe de France', 'CDF'],
    ['cdffem', 'Coupe de France Féminine', 'CDF fém.'],
    ['coupeopen', 'Coupe I&V', 'I&V'],
    ['promo', 'Coupe Promotion', 'Promo'],
    ['champvet', 'Championnat Vétéran', 'Champ. vét.'],
    ['coupevet', 'Coupe Vétéran', 'Coupe vét.'],
    ['rempopen', 'Remplaçant Open', 'Rempl. Open'],
    ['rempvet', 'Remplaçant Vétéran', 'Rempl. vét.'],
  ];
  // Les dates du comité 2027 (calendrier du CD35). Une compétition sans liste de dates n'a qu'une phrase.
  // Une date marquée [libellé, 1] se coche en deux fois : matin et après-midi.
  var COMPET = {
    openfem: ['Championnat Open / Féminine', [['Dimanche 21 mars · toute la journée'], ['Dimanche 2 mai · 14h30'], ['Dimanche 5 septembre · toute la journée'], ['Dimanche 26 septembre · toute la journée'], ['Samedi 16 octobre · phase finale']]],
    cdf: ['Coupe de France', [['Dimanche 21 février · 1er tour'], ['Dimanche 28 février · 2e tour'], ['Dimanche 14 mars · 3e tour'], ['Dimanche 20 juin · 4e tour'], ['Samedi 30 octobre · 32e et 16e de finale'], ['Dimanche 31 octobre · 8e de finale']]],
    cdffem: ['Coupe de France Féminine', [], 'Mêmes week-ends que la Coupe de France, le samedi.'],
    coupeopen: ['Coupe I&V', [['Dimanche 28 février · 1er tour'], ['Dimanche 14 mars · 2e tour'], ['Dimanche 20 juin · 3e tour'], ['Dimanche 19 septembre · 4e tour'], ['Samedi 9 octobre · phase finale']]],
    promo: ['Coupe Promotion', [['Dimanche 28 février · 1er tour'], ['Dimanche 14 mars · 2e tour'], ['Dimanche 20 juin · 3e tour'], ['Dimanche 19 septembre · 4e tour'], ['Samedi 9 octobre · phase finale']]],
    champvet: ['Championnat Vétéran', [['Mardi 16 mars'], ['Mardi 30 mars'], ['Mardi 6 avril'], ['Mardi 20 avril'], ['Mardi 27 avril'], ['Mardi 11 mai'], ['Mardi 25 mai'], ['Mardi 1er juin'], ['Mardi 14 septembre'], ['Mardi 21 septembre'], ['Mardi 12 octobre · phase finale']]],
    coupevet: ['Coupe Vétéran', [['Jeudi 4 mars · 1er tour'], ['Jeudi 18 mars · 2e tour'], ['Jeudi 22 avril · 3e tour'], ['Jeudi 20 mai · 4e tour'], ['Jeudi 10 juin · 5e tour'], ['Jeudi 17 juin · 6e tour'], ['Jeudi 30 septembre · 7e tour'], ['Jeudi 14 octobre · finale']]],
  };
  // Équipe cochée -> compétitions dont on demande les absences.
  var LIEN = { openfem: ['openfem'], cdf: ['cdf'], cdffem: ['cdffem'], coupeopen: ['coupeopen'], promo: ['promo'], champvet: ['champvet'], coupevet: ['coupevet'], rempopen: ['openfem'], rempvet: ['champvet', 'coupevet'] };
  var VETERAN = ['champvet', 'coupevet', 'rempvet'];

  var equipe = function (code) { return EQUIPES.filter(function (q) { return q[0] === code; })[0]; };
  function nomEquipe(code) { var q = equipe(code); return q ? q[1] : code; }
  function nomCompetition(code) { return COMPET[code] ? COMPET[code][0] : nomEquipe(code); }

  // Les compétitions dont on demande les absences, pour ces équipes, sans doublon, dans l'ordre des équipes.
  function competitionsDe(equipes) {
    var vues = [];
    (equipes || []).forEach(function (q) { (LIEN[q] || []).forEach(function (c) { if (vues.indexOf(c) < 0) vues.push(c); }); });
    return vues;
  }
  // Les dates à cocher d'une compétition : { valeur, libelle }.
  function datesDe(competition) {
    var C = COMPET[competition], liste = [];
    if (!C) return liste;
    C[1].forEach(function (d) {
      (d[1] ? [' · matin', ' · après-midi'] : ['']).forEach(function (m) { liste.push({ valeur: competition + '|' + d[0] + m, libelle: d[0] + m }); });
    });
    return liste;
  }
  // Les absences qui portent sur une compétition encore demandée par ces équipes (les autres ne veulent plus rien dire).
  function absencesGardees(equipes, absences) {
    var c = competitionsDe(equipes);
    return (absences || []).filter(function (a) { return c.indexOf(String(a).split('|')[0]) >= 0; });
  }
  // « CDF · Champ. vét. » : les équipes en abrégé, pour une colonne étroite.
  function abrege(equipes) {
    return (equipes || []).map(function (code) { var q = equipe(code); return q ? q[2] : code; }).join(' · ');
  }
  // Une absence lisible : « Coupe de France : Dimanche 21 février · 1er tour ».
  function absenceLisible(a) {
    var morceaux = String(a).split('|');
    return nomCompetition(morceaux[0]) + ' : ' + morceaux.slice(1).join('|');
  }
  // Une absence en date courte : « 21/02 » (le libellé commence par « Dimanche 21 février »).
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function dateCourte(a) {
    var libelle = String(a).split('|').slice(1).join('|'), m = libelle.match(/(\d{1,2})(?:er)?\s+([a-zéû]+)/i);
    if (!m || MOIS.indexOf(m[2].toLowerCase()) < 0) return libelle;
    return ('0' + m[1]).slice(-2) + '/' + ('0' + (MOIS.indexOf(m[2].toLowerCase()) + 1)).slice(-2);
  }
  // Vétéran : 60 ans ou plus au 1er janvier de la saison. Date de naissance au format AAAA-MM-JJ.
  function estVeteran(naissance, saison) { return !!naissance && String(naissance) <= (saison - 60) + '-01-01'; }
  var estEquipeVeteran = function (code) { return VETERAN.indexOf(code) >= 0; };
  // Seuls les licenciés (au club ou ailleurs) jouent en équipe et donnent leurs absences.
  var joueEnEquipe = function (formule) { return formule === 'licence' || formule === 'ailleurs'; };

  // L'inscription est validée dès que le bureau a noté un paiement, ou « ne renouvelle pas ».
  function inscriptionValidee(cotisation) {
    return !!cotisation && (!!cotisation.mode_paiement || cotisation.formule === 'non');
  }

  // La réponse au sondage après la vérification au bureau.
  //   avant : la ligne de sondage_reponses ({ reponses, source }) ou rien ;
  //   saisie : { formule, anniversaires, equipes, absences } lus dans la fenêtre d'inscription.
  // Rend { reponses, source } à enregistrer, ou null s'il n'y a rien à enregistrer (pas de formule).
  // Une réponse en ligne corrigée reste « en_ligne » ; une réponse créée par le club est « papier ».
  function reponseBureau(avant, saisie) {
    if (!saisie || !saisie.formule) return null;
    var f = saisie.formule, equipe = joueEnEquipe(f);
    var precedentes = (avant && avant.reponses) || {};
    var equipes = equipe ? (saisie.equipes || []).slice() : [];
    var reponses = Object.assign({}, precedentes, {
      formule: f,
      anniversaires: f === 'non' ? null : !!saisie.anniversaires,
      equipes: equipes,
      absences: equipe ? absencesGardees(equipes, saisie.absences) : [],
    });
    if (f === 'non') reponses.coordonnees = null;
    else if (!('coordonnees' in reponses)) reponses.coordonnees = null;
    return { reponses: reponses, source: avant ? (avant.source || 'en_ligne') : 'papier' };
  }

  var api = {
    EQUIPES: EQUIPES, COMPET: COMPET, LIEN: LIEN,
    nomEquipe: nomEquipe, nomCompetition: nomCompetition, competitionsDe: competitionsDe, datesDe: datesDe,
    absencesGardees: absencesGardees, abrege: abrege, absenceLisible: absenceLisible, dateCourte: dateCourte,
    estVeteran: estVeteran, estEquipeVeteran: estEquipeVeteran, joueEnEquipe: joueEnEquipe,
    inscriptionValidee: inscriptionValidee, reponseBureau: reponseBureau,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.SondageEquipes = api;
})(this);
