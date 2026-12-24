// Planète Pétanque — les règles de la campagne de réinscription (page Inscriptions de l'admin).
// Formules, tarifs, paiement en attente, inscription validée, « Sans réponse » et compteurs :
// écrits une seule fois ici, testés par scripts/campagne.test.js. La base (supabase/campagne.sql,
// sondage-bureau.sql) reste l'autorité pour ce qu'elle contrôle ; ce module dit la même chose à l'écran.
(function (racine) {
  // Les 4 formules (supabase/campagne.sql). « Licencié » tout court : la licence prise au club.
  var NOMS_FORMULE = { adherent: 'Adhérent', licence: 'Licencié', ailleurs: 'Adhérent, licencié dans un autre club', non: 'Ne renouvelle pas' };
  // Les formules d'un membre qui s'inscrit (et paie) ; leur tarif dans les réglages.
  var FORMULES_INSCRITES = ['adherent', 'licence', 'ailleurs'];
  var NOMS_MODE = { cheque: 'Chèque', especes: 'Espèces', carte: 'Carte bleue' };
  var APERO_PAR_DEFAUT = 10;

  var vide = function (x) { return x === null || x === undefined; };

  // De septembre à décembre, la campagne prépare l'année suivante ; le reste de l'année, celle en cours.
  function saison(date) { var d = date || new Date(); return d.getMonth() >= 8 ? d.getFullYear() + 1 : d.getFullYear(); }

  function estInscrite(formule) { return FORMULES_INSCRITES.indexOf(formule) >= 0; }

  // Les apéros anniversaires : un supplément au choix du membre (10 € si les réglages n'en disent rien).
  function prixApero(reglages) { var r = reglages || {}; return vide(r.tarif_apero) ? APERO_PAR_DEFAUT : Number(r.tarif_apero); }

  // Le tarif d'une formule d'après les réglages de la campagne, ou null s'il n'est pas réglé.
  function tarifDe(reglages, formule) {
    var r = reglages || {};
    var t = formule === 'adherent' ? r.tarif_adhesion : formule === 'licence' ? r.tarif_licence : formule === 'ailleurs' ? r.tarif_ailleurs : null;
    return vide(t) ? null : Number(t);
  }

  // L'état d'un membre dans la campagne, d'après sa cotisation de la saison :
  // 'attente' (pas encore vu), 'adherent', 'licence', 'ailleurs' ou 'non'.
  function etat(cotisation) { return (cotisation && cotisation.formule) || 'attente'; }

  // Paiement en attente : inscrit, mais ni mode de paiement ni date de paiement notés.
  // (Une ancienne cotisation peut n'avoir qu'une date : elle est payée.)
  function aPayer(cotisation) {
    return !!cotisation && estInscrite(cotisation.formule) && !cotisation.mode_paiement && !cotisation.payee_le;
  }

  // Inscription validée (ADR 0002) : un mode de paiement noté, ou « ne renouvelle pas ».
  // Même règle que sondage_valide_le dans la base, qui verrouille le lien du sondage.
  function validee(cotisation) {
    return !!cotisation && (!!cotisation.mode_paiement || cotisation.formule === 'non');
  }

  // « Sans réponse » : les équipes et absences encore à saisir pour un licencié au club
  // qui n'a aucune réponse au sondage (ni en ligne ni papier). Pas encore vu : licencié au club
  // si sa licence actuelle est prise ici. Les adhérents et licenciés ailleurs ne jouent pas pour le club.
  function sansReponse(cotisation, reponse, joueur, clubId) {
    if (reponse) return false;
    if (cotisation && cotisation.formule) return cotisation.formule === 'licence';
    return !!joueur && !!joueur.licence_numero && joueur.licence_club_id === clubId;
  }

  // Le montant à proposer quand on choisit une formule dans la fenêtre d'inscription.
  //   actuel : le montant affiché ('' s'il est vide) ; apero : true si les apéros sont cochés.
  // Un montant saisi à la main n'est pas écrasé : seul un champ vide, ou resté sur un tarif
  // (apéros compris ou non), prend le tarif de la nouvelle formule. Rend le montant à afficher.
  function montantPropose(reglages, formule, actuel, apero) {
    var tarif = tarifDe(reglages, formule);
    if (tarif === null) return actuel;
    var supplement = apero ? prixApero(reglages) : 0;
    var tarifs = FORMULES_INSCRITES.map(function (f) { return tarifDe(reglages, f); }).filter(function (t) { return t !== null; });
    var vu = actuel === '' || vide(actuel) ? null : Number(actuel);
    var surTarif = vu !== null && tarifs.some(function (t) { return t === vu || (supplement > 0 && t + supplement === vu); });
    if (vu !== null && !surTarif) return actuel;
    return tarif + (estInscrite(formule) ? supplement : 0);
  }

  // Le montant quand on coche ou décoche les apéros : le prix en plus ou en moins, s'il est rempli.
  function montantAvecApero(reglages, actuel, coche) {
    if (actuel === '' || vide(actuel) || isNaN(Number(actuel))) return actuel;
    var p = prixApero(reglages);
    return Math.max(0, Number(actuel) + (coche ? p : -p));
  }

  // Les compteurs de la campagne pour une liste de cotisations (une par membre actif, ou null s'il n'en a pas).
  function bilan(cotisations) {
    var compte = { attente: 0, adherent: 0, licence: 0, ailleurs: 0, non: 0 }, caisse = { cheque: 0, especes: 0, carte: 0 }, restant = 0, du = 0;
    (cotisations || []).forEach(function (c) {
      var e = etat(c);
      if (compte[e] !== undefined) compte[e]++;
      if (aPayer(c)) { restant++; du += Number(c.montant) || 0; }
      else if (c && c.mode_paiement && caisse[c.mode_paiement] !== undefined) caisse[c.mode_paiement] += Number(c.montant) || 0;
    });
    return {
      compte: compte, inscrits: compte.adherent + compte.licence + compte.ailleurs,
      restant: restant, du: du, caisse: caisse, encaisse: caisse.cheque + caisse.especes + caisse.carte,
    };
  }

  var api = {
    NOMS_FORMULE: NOMS_FORMULE, FORMULES_INSCRITES: FORMULES_INSCRITES, NOMS_MODE: NOMS_MODE,
    saison: saison, estInscrite: estInscrite, prixApero: prixApero, tarifDe: tarifDe,
    etat: etat, aPayer: aPayer, validee: validee, sansReponse: sansReponse,
    montantPropose: montantPropose, montantAvecApero: montantAvecApero, bilan: bilan,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.Campagne = api;
})(this);
