// Planète Pétanque — la liste des membres à imprimer ou à sortir en fichier (page Inscriptions, bouton « Imprimer »).
// Les champs proposés dans la fenêtre et le tableau obtenu sont écrits ici une seule fois :
// la page imprimée et le fichier .xlsx (Excel, Google Sheets) disent ainsi la même chose.
(function (racine) {
  var texte = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
  // AAAA-MM-JJ -> JJ/MM/AAAA.
  var dateFr = function (d) { var m = texte(d).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  // Numéro de licence sur 8 chiffres : « 3512039 » devient « 03512039 ».
  var lic8 = function (n) { var x = texte(n).replace(/\s/g, ''); return /^\d{1,7}$/.test(x) ? ('00000000' + x).slice(-8) : x; };

  // Un membre : { joueur, fiche (coordonnees_adherents), naissance: 'AAAA-MM-JJ', clubLicence, cotisation,
  //   inscription, paiement, sondage, equipes, absences, feuille: true/false, roles, bureau } ; ce qui manque sort vide.
  // Chaque champ : c (code), t (titre de colonne), l (largeur dans le tableur), v (valeur).
  var GROUPES = [
    ['Identité', [
      { c: 'nom', t: 'Nom', l: 18, v: function (m) { return m.joueur.nom; } },
      { c: 'prenom', t: 'Prénom', l: 16, v: function (m) { return m.joueur.prenom; } },
      { c: 'surnom', t: 'Surnom', l: 14, v: function (m) { return m.joueur.surnom; } },
      { c: 'sexe', t: 'Sexe', l: 8, v: function (m) { return m.joueur.sexe === 'H' ? 'Homme' : m.joueur.sexe === 'F' ? 'Femme' : ''; } },
      { c: 'naissance', t: 'Date de naissance', l: 16, v: function (m) { return dateFr(m.naissance); } },
      { c: 'annee', t: 'Année de naissance', l: 12, v: function (m) { return m.joueur.naissance_annee; } },
      { c: 'lieu', t: 'Lieu de naissance', l: 24, v: function (m) { return m.fiche.lieu_naissance; } },
    ]],
    ['Coordonnées', [
      { c: 'adresse', t: 'Adresse', l: 34, v: function (m) { return m.fiche.adresse; } },
      { c: 'cp', t: 'Code postal', l: 11, v: function (m) { return m.fiche.code_postal; } },
      { c: 'ville', t: 'Ville', l: 24, v: function (m) { return m.fiche.ville; } },
      { c: 'telephone', t: 'Téléphone', l: 16, v: function (m) { return m.fiche.telephone; } },
      { c: 'email', t: 'E-mail', l: 30, v: function (m) { return m.fiche.email; } },
    ]],
    ['Licence', [
      { c: 'licence', t: 'N° de licence', l: 13, v: function (m) { return lic8(m.joueur.licence_numero); } },
      { c: 'clubLicence', t: 'Club de licence', l: 22, v: function (m) { return m.clubLicence; } },
      { c: 'saisonLicence', t: 'Saison de licence', l: 11, v: function (m) { return m.joueur.licence_numero ? m.joueur.licence_saison : ''; } },
      { c: 'certificat', t: 'Certificat médical', l: 18, v: function (m) { return m.fiche.certificat_a_jour ? ('À jour ' + dateFr(m.fiche.certificat_date)).trim() : 'Non'; } },
    ]],
    ['Inscription', [
      { c: 'inscription', t: 'Inscription', l: 20, v: function (m) { return m.inscription; } },
      // Un nombre, pour que la colonne s'additionne dans le tableur. « Ne renouvelle pas » : pas de montant.
      { c: 'montant', t: 'Montant (€)', l: 11, nombre: true, v: function (m) {
        var c = m.cotisation; return !c || c.formule === 'non' || texte(c.montant) === '' ? '' : Number(c.montant); } },
      { c: 'paiement', t: 'Paiement', l: 14, v: function (m) { return m.paiement; } },
      { c: 'payeLe', t: 'Payé le', l: 12, v: function (m) { return dateFr((m.cotisation || {}).payee_le); } },
      { c: 'note', t: 'Note', l: 30, v: function (m) { return (m.cotisation || {}).note; } },
      { c: 'feuille', t: 'Feuille', l: 8, v: function (m) { return m.feuille ? 'Oui' : 'Non'; } },
    ]],
    ['Sondage', [
      { c: 'sondage', t: 'Réponse au sondage', l: 14, v: function (m) { return m.sondage; } },
      { c: 'equipes', t: 'Équipes', l: 34, v: function (m) { return m.equipes; } },
      { c: 'absences', t: 'Absences', l: 50, v: function (m) { return m.absences; } },
    ]],
    ['Club', [
      { c: 'roles', t: 'Rôles', l: 24, v: function (m) { return m.roles; } },
      { c: 'bureau', t: 'Bureau', l: 18, v: function (m) { return m.bureau; } },
    ]],
  ];
  // Cochés la première fois ; ensuite, la page retient le dernier choix.
  var PAR_DEFAUT = ['nom', 'prenom', 'telephone', 'email', 'licence', 'inscription'];

  // Les champs choisis, toujours dans l'ordre de la fenêtre ; un code inconnu est ignoré.
  function champs(codes) {
    return GROUPES.reduce(function (t, g) { return t.concat(g[1]); }, []).filter(function (x) { return codes.indexOf(x.c) >= 0; });
  }
  // { entetes, lignes, largeurs, nombres } : une ligne par membre, dans l'ordre reçu.
  function tableau(membres, codes) {
    var choisis = champs(codes);
    return {
      entetes: choisis.map(function (x) { return x.t; }),
      largeurs: choisis.map(function (x) { return x.l; }),
      nombres: choisis.map(function (x) { return !!x.nombre; }),
      lignes: membres.map(function (m) {
        var complet = Object.assign({}, m, { joueur: m.joueur || {}, fiche: m.fiche || {} });
        return choisis.map(function (x) { var v = x.v(complet); return typeof v === 'number' && x.nombre ? v : texte(v); });
      }),
    };
  }

  // La place des colonnes selon le papier : 0 (à l'aise), 1 (écrire plus petit) ou 2 (très serré, mots coupés au besoin).
  // En moyenne 27 mm par colonne pour une écriture normale, 17 mm pour la petite. Marges de 10 mm déduites.
  var LARGEUR_UTILE = { 'A4 portrait': 190, 'A4 landscape': 277, 'A3 portrait': 277, 'A3 landscape': 400 };
  function serrage(nombre, format, sens) {
    var largeur = LARGEUR_UTILE[format + ' ' + sens] || 190;
    return nombre <= Math.floor(largeur / 27) ? 0 : nombre <= Math.floor(largeur / 17) ? 1 : 2;
  }

  var api = { GROUPES: GROUPES, PAR_DEFAUT: PAR_DEFAUT, champs: champs, tableau: tableau, serrage: serrage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.ListeMembres = api;
})(this);
