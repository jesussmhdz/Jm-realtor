(function () {
  "use strict";

  var COUNTRIES = [{"iso":"AF","dial":"93","en":"Afghanistan","es":"Afganistán","aka":[]},{"iso":"AL","dial":"355","en":"Albania","es":"Albania","aka":[]},{"iso":"DZ","dial":"213","en":"Algeria","es":"Argelia","aka":[]},{"iso":"AD","dial":"376","en":"Andorra","es":"Andorra","aka":[]},{"iso":"AO","dial":"244","en":"Angola","es":"Angola","aka":[]},{"iso":"AG","dial":"1268","en":"Antigua and Barbuda","es":"Antigua y Barbuda","aka":["Antigua"]},{"iso":"AR","dial":"54","en":"Argentina","es":"Argentina","aka":[]},{"iso":"AM","dial":"374","en":"Armenia","es":"Armenia","aka":[]},{"iso":"AU","dial":"61","en":"Australia","es":"Australia","aka":[]},{"iso":"AT","dial":"43","en":"Austria","es":"Austria","aka":[]},{"iso":"AZ","dial":"994","en":"Azerbaijan","es":"Azerbaiyán","aka":[]},{"iso":"BS","dial":"1242","en":"Bahamas","es":"Bahamas","aka":[]},{"iso":"BH","dial":"973","en":"Bahrain","es":"Baréin","aka":["Bahrein","Baréin"]},{"iso":"BD","dial":"880","en":"Bangladesh","es":"Bangladés","aka":["Bangladesh"]},{"iso":"BB","dial":"1246","en":"Barbados","es":"Barbados","aka":[]},{"iso":"BY","dial":"375","en":"Belarus","es":"Bielorrusia","aka":[]},{"iso":"BE","dial":"32","en":"Belgium","es":"Bélgica","aka":["Belgica"]},{"iso":"BZ","dial":"501","en":"Belize","es":"Belice","aka":[]},{"iso":"BJ","dial":"229","en":"Benin","es":"Benín","aka":["Benin"]},{"iso":"BT","dial":"975","en":"Bhutan","es":"Bután","aka":["Bhutan"]},{"iso":"BO","dial":"591","en":"Bolivia","es":"Bolivia","aka":[]},{"iso":"BA","dial":"387","en":"Bosnia and Herzegovina","es":"Bosnia y Herzegovina","aka":["Bosnia"]},{"iso":"BW","dial":"267","en":"Botswana","es":"Botsuana","aka":[]},{"iso":"BR","dial":"55","en":"Brazil","es":"Brasil","aka":[]},{"iso":"BN","dial":"673","en":"Brunei","es":"Brunéi","aka":["Brunei"]},{"iso":"BG","dial":"359","en":"Bulgaria","es":"Bulgaria","aka":[]},{"iso":"BF","dial":"226","en":"Burkina Faso","es":"Burkina Faso","aka":[]},{"iso":"BI","dial":"257","en":"Burundi","es":"Burundi","aka":[]},{"iso":"CV","dial":"238","en":"Cabo Verde","es":"Cabo Verde","aka":["Cape Verde"]},{"iso":"KH","dial":"855","en":"Cambodia","es":"Camboya","aka":[]},{"iso":"CM","dial":"237","en":"Cameroon","es":"Camerún","aka":["Cameroon"]},{"iso":"CA","dial":"1","en":"Canada","es":"Canadá","aka":["Canada"]},{"iso":"CF","dial":"236","en":"Central African Republic","es":"República Centroafricana","aka":[]},{"iso":"TD","dial":"235","en":"Chad","es":"Chad","aka":[]},{"iso":"CL","dial":"56","en":"Chile","es":"Chile","aka":[]},{"iso":"CN","dial":"86","en":"China","es":"China","aka":[]},{"iso":"CO","dial":"57","en":"Colombia","es":"Colombia","aka":[]},{"iso":"KM","dial":"269","en":"Comoros","es":"Comoras","aka":[]},{"iso":"CG","dial":"242","en":"Congo","es":"Congo","aka":["Congo-Brazzaville","Republic of the Congo"]},{"iso":"CD","dial":"243","en":"Democratic Republic of the Congo","es":"República Democrática del Congo","aka":["DRC","RDC","Congo-Kinshasa","Zaire"]},{"iso":"CR","dial":"506","en":"Costa Rica","es":"Costa Rica","aka":[]},{"iso":"CI","dial":"225","en":"Côte d'Ivoire","es":"Costa de Marfil","aka":["Ivory Coast","Cote d'Ivoire","Costa de Marfil"]},{"iso":"HR","dial":"385","en":"Croatia","es":"Croacia","aka":[]},{"iso":"CU","dial":"53","en":"Cuba","es":"Cuba","aka":[]},{"iso":"CY","dial":"357","en":"Cyprus","es":"Chipre","aka":[]},{"iso":"CZ","dial":"420","en":"Czechia","es":"Chequia","aka":["Czech Republic","Republica Checa","República Checa"]},{"iso":"DK","dial":"45","en":"Denmark","es":"Dinamarca","aka":[]},{"iso":"DJ","dial":"253","en":"Djibouti","es":"Yibuti","aka":[]},{"iso":"DM","dial":"1767","en":"Dominica","es":"Dominica","aka":[]},{"iso":"DO","dial":"1809","en":"Dominican Republic","es":"República Dominicana","aka":["RD"]},{"iso":"EC","dial":"593","en":"Ecuador","es":"Ecuador","aka":[]},{"iso":"EG","dial":"20","en":"Egypt","es":"Egipto","aka":[]},{"iso":"SV","dial":"503","en":"El Salvador","es":"El Salvador","aka":[]},{"iso":"GQ","dial":"240","en":"Equatorial Guinea","es":"Guinea Ecuatorial","aka":[]},{"iso":"ER","dial":"291","en":"Eritrea","es":"Eritrea","aka":[]},{"iso":"EE","dial":"372","en":"Estonia","es":"Estonia","aka":[]},{"iso":"SZ","dial":"268","en":"Eswatini","es":"Esuatini","aka":["Swaziland","Suazilandia"]},{"iso":"ET","dial":"251","en":"Ethiopia","es":"Etiopía","aka":["Etiopia"]},{"iso":"FJ","dial":"679","en":"Fiji","es":"Fiyi","aka":[]},{"iso":"FI","dial":"358","en":"Finland","es":"Finlandia","aka":[]},{"iso":"FR","dial":"33","en":"France","es":"Francia","aka":[]},{"iso":"GA","dial":"241","en":"Gabon","es":"Gabón","aka":["Gabon"]},{"iso":"GM","dial":"220","en":"Gambia","es":"Gambia","aka":[]},{"iso":"GE","dial":"995","en":"Georgia","es":"Georgia","aka":[]},{"iso":"DE","dial":"49","en":"Germany","es":"Alemania","aka":[]},{"iso":"GH","dial":"233","en":"Ghana","es":"Ghana","aka":[]},{"iso":"GR","dial":"30","en":"Greece","es":"Grecia","aka":[]},{"iso":"GD","dial":"1473","en":"Grenada","es":"Granada","aka":[]},{"iso":"GT","dial":"502","en":"Guatemala","es":"Guatemala","aka":[]},{"iso":"GN","dial":"224","en":"Guinea","es":"Guinea","aka":[]},{"iso":"GW","dial":"245","en":"Guinea-Bissau","es":"Guinea-Bisáu","aka":["Guinea-Bissau"]},{"iso":"GY","dial":"592","en":"Guyana","es":"Guyana","aka":[]},{"iso":"HT","dial":"509","en":"Haiti","es":"Haití","aka":["Haiti"]},{"iso":"HN","dial":"504","en":"Honduras","es":"Honduras","aka":[]},{"iso":"HK","dial":"852","en":"Hong Kong","es":"Hong Kong","aka":[]},{"iso":"HU","dial":"36","en":"Hungary","es":"Hungría","aka":["Hungria"]},{"iso":"IS","dial":"354","en":"Iceland","es":"Islandia","aka":[]},{"iso":"IN","dial":"91","en":"India","es":"India","aka":[]},{"iso":"ID","dial":"62","en":"Indonesia","es":"Indonesia","aka":[]},{"iso":"IR","dial":"98","en":"Iran","es":"Irán","aka":["Iran"]},{"iso":"IQ","dial":"964","en":"Iraq","es":"Irak","aka":[]},{"iso":"IE","dial":"353","en":"Ireland","es":"Irlanda","aka":[]},{"iso":"IL","dial":"972","en":"Israel","es":"Israel","aka":[]},{"iso":"IT","dial":"39","en":"Italy","es":"Italia","aka":[]},{"iso":"JM","dial":"1876","en":"Jamaica","es":"Jamaica","aka":[]},{"iso":"JP","dial":"81","en":"Japan","es":"Japón","aka":["Japon"]},{"iso":"JO","dial":"962","en":"Jordan","es":"Jordania","aka":[]},{"iso":"KZ","dial":"7","en":"Kazakhstan","es":"Kazajistán","aka":["Kazajistan"]},{"iso":"KE","dial":"254","en":"Kenya","es":"Kenia","aka":[]},{"iso":"KI","dial":"686","en":"Kiribati","es":"Kiribati","aka":[]},{"iso":"XK","dial":"383","en":"Kosovo","es":"Kosovo","aka":[]},{"iso":"KW","dial":"965","en":"Kuwait","es":"Kuwait","aka":[]},{"iso":"KG","dial":"996","en":"Kyrgyzstan","es":"Kirguistán","aka":["Kirguistan"]},{"iso":"LA","dial":"856","en":"Laos","es":"Laos","aka":[]},{"iso":"LV","dial":"371","en":"Latvia","es":"Letonia","aka":[]},{"iso":"LB","dial":"961","en":"Lebanon","es":"Líbano","aka":["Libano"]},{"iso":"LS","dial":"266","en":"Lesotho","es":"Lesoto","aka":[]},{"iso":"LR","dial":"231","en":"Liberia","es":"Liberia","aka":["Liberia"]},{"iso":"LY","dial":"218","en":"Libya","es":"Libia","aka":[]},{"iso":"LI","dial":"423","en":"Liechtenstein","es":"Liechtenstein","aka":[]},{"iso":"LT","dial":"370","en":"Lithuania","es":"Lituania","aka":[]},{"iso":"LU","dial":"352","en":"Luxembourg","es":"Luxemburgo","aka":[]},{"iso":"MO","dial":"853","en":"Macao","es":"Macao","aka":["Macau"]},{"iso":"MG","dial":"261","en":"Madagascar","es":"Madagascar","aka":[]},{"iso":"MW","dial":"265","en":"Malawi","es":"Malaui","aka":[]},{"iso":"MY","dial":"60","en":"Malaysia","es":"Malasia","aka":[]},{"iso":"MV","dial":"960","en":"Maldives","es":"Maldivas","aka":[]},{"iso":"ML","dial":"223","en":"Mali","es":"Malí","aka":["Mali"]},{"iso":"MT","dial":"356","en":"Malta","es":"Malta","aka":[]},{"iso":"MH","dial":"692","en":"Marshall Islands","es":"Islas Marshall","aka":[]},{"iso":"MR","dial":"222","en":"Mauritania","es":"Mauritania","aka":[]},{"iso":"MU","dial":"230","en":"Mauritius","es":"Mauricio","aka":[]},{"iso":"MX","dial":"52","en":"Mexico","es":"México","aka":["Mexico","MX"]},{"iso":"FM","dial":"691","en":"Micronesia","es":"Micronesia","aka":[]},{"iso":"MD","dial":"373","en":"Moldova","es":"Moldavia","aka":[]},{"iso":"MC","dial":"377","en":"Monaco","es":"Mónaco","aka":["Monaco"]},{"iso":"MN","dial":"976","en":"Mongolia","es":"Mongolia","aka":[]},{"iso":"ME","dial":"382","en":"Montenegro","es":"Montenegro","aka":[]},{"iso":"MA","dial":"212","en":"Morocco","es":"Marruecos","aka":[]},{"iso":"MZ","dial":"258","en":"Mozambique","es":"Mozambique","aka":[]},{"iso":"MM","dial":"95","en":"Myanmar","es":"Myanmar","aka":["Burma","Birmania"]},{"iso":"NA","dial":"264","en":"Namibia","es":"Namibia","aka":[]},{"iso":"NR","dial":"674","en":"Nauru","es":"Nauru","aka":[]},{"iso":"NP","dial":"977","en":"Nepal","es":"Nepal","aka":[]},{"iso":"NL","dial":"31","en":"Netherlands","es":"Países Bajos","aka":["Holanda","Netherlands","Paises Bajos"]},{"iso":"NZ","dial":"64","en":"New Zealand","es":"Nueva Zelanda","aka":[]},{"iso":"NI","dial":"505","en":"Nicaragua","es":"Nicaragua","aka":[]},{"iso":"NE","dial":"227","en":"Niger","es":"Níger","aka":["Niger"]},{"iso":"NG","dial":"234","en":"Nigeria","es":"Nigeria","aka":[]},{"iso":"KP","dial":"850","en":"North Korea","es":"Corea del Norte","aka":[]},{"iso":"MK","dial":"389","en":"North Macedonia","es":"Macedonia del Norte","aka":["Macedonia"]},{"iso":"NO","dial":"47","en":"Norway","es":"Noruega","aka":[]},{"iso":"OM","dial":"968","en":"Oman","es":"Omán","aka":["Oman"]},{"iso":"PK","dial":"92","en":"Pakistan","es":"Pakistán","aka":["Pakistan"]},{"iso":"PW","dial":"680","en":"Palau","es":"Palaos","aka":[]},{"iso":"PS","dial":"970","en":"Palestine","es":"Palestina","aka":[]},{"iso":"PA","dial":"507","en":"Panama","es":"Panamá","aka":["Panama"]},{"iso":"PG","dial":"675","en":"Papua New Guinea","es":"Papúa Nueva Guinea","aka":["Papua"]},{"iso":"PY","dial":"595","en":"Paraguay","es":"Paraguay","aka":[]},{"iso":"PE","dial":"51","en":"Peru","es":"Perú","aka":["Peru"]},{"iso":"PH","dial":"63","en":"Philippines","es":"Filipinas","aka":[]},{"iso":"PL","dial":"48","en":"Poland","es":"Polonia","aka":[]},{"iso":"PT","dial":"351","en":"Portugal","es":"Portugal","aka":[]},{"iso":"PR","dial":"1787","en":"Puerto Rico","es":"Puerto Rico","aka":[]},{"iso":"QA","dial":"974","en":"Qatar","es":"Catar","aka":["Qatar","Katar"]},{"iso":"RO","dial":"40","en":"Romania","es":"Rumanía","aka":["Rumania"]},{"iso":"RU","dial":"7","en":"Russia","es":"Rusia","aka":[]},{"iso":"RW","dial":"250","en":"Rwanda","es":"Ruanda","aka":[]},{"iso":"KN","dial":"1869","en":"Saint Kitts and Nevis","es":"San Cristóbal y Nieves","aka":[]},{"iso":"LC","dial":"1758","en":"Saint Lucia","es":"Santa Lucía","aka":["Santa Lucia"]},{"iso":"VC","dial":"1784","en":"Saint Vincent and the Grenadines","es":"San Vicente y las Granadinas","aka":[]},{"iso":"WS","dial":"685","en":"Samoa","es":"Samoa","aka":[]},{"iso":"SM","dial":"378","en":"San Marino","es":"San Marino","aka":[]},{"iso":"ST","dial":"239","en":"São Tomé and Príncipe","es":"Santo Tomé y Príncipe","aka":["Sao Tome"]},{"iso":"SA","dial":"966","en":"Saudi Arabia","es":"Arabia Saudita","aka":["Arabia Saudí","Saudi"]},{"iso":"SN","dial":"221","en":"Senegal","es":"Senegal","aka":[]},{"iso":"RS","dial":"381","en":"Serbia","es":"Serbia","aka":[]},{"iso":"SC","dial":"248","en":"Seychelles","es":"Seychelles","aka":[]},{"iso":"SL","dial":"232","en":"Sierra Leone","es":"Sierra Leona","aka":[]},{"iso":"SG","dial":"65","en":"Singapore","es":"Singapur","aka":[]},{"iso":"SK","dial":"421","en":"Slovakia","es":"Eslovaquia","aka":[]},{"iso":"SI","dial":"386","en":"Slovenia","es":"Eslovenia","aka":[]},{"iso":"SB","dial":"677","en":"Solomon Islands","es":"Islas Salomón","aka":["Islas Salomon"]},{"iso":"SO","dial":"252","en":"Somalia","es":"Somalia","aka":[]},{"iso":"ZA","dial":"27","en":"South Africa","es":"Sudáfrica","aka":["Sudafrica"]},{"iso":"KR","dial":"82","en":"South Korea","es":"Corea del Sur","aka":["Korea","Corea"]},{"iso":"SS","dial":"211","en":"South Sudan","es":"Sudán del Sur","aka":["Sudan del Sur"]},{"iso":"ES","dial":"34","en":"Spain","es":"España","aka":["Espana","España","Spa"]},{"iso":"LK","dial":"94","en":"Sri Lanka","es":"Sri Lanka","aka":[]},{"iso":"SD","dial":"249","en":"Sudan","es":"Sudán","aka":["Sudan"]},{"iso":"SR","dial":"597","en":"Suriname","es":"Surinam","aka":[]},{"iso":"SE","dial":"46","en":"Sweden","es":"Suecia","aka":[]},{"iso":"CH","dial":"41","en":"Switzerland","es":"Suiza","aka":[]},{"iso":"SY","dial":"963","en":"Syria","es":"Siria","aka":[]},{"iso":"TW","dial":"886","en":"Taiwan","es":"Taiwán","aka":["Taiwan"]},{"iso":"TJ","dial":"992","en":"Tajikistan","es":"Tayikistán","aka":["Tayikistan"]},{"iso":"TZ","dial":"255","en":"Tanzania","es":"Tanzania","aka":[]},{"iso":"TH","dial":"66","en":"Thailand","es":"Tailandia","aka":[]},{"iso":"TL","dial":"670","en":"Timor-Leste","es":"Timor Oriental","aka":["East Timor"]},{"iso":"TG","dial":"228","en":"Togo","es":"Togo","aka":[]},{"iso":"TO","dial":"676","en":"Tonga","es":"Tonga","aka":[]},{"iso":"TT","dial":"1868","en":"Trinidad and Tobago","es":"Trinidad y Tobago","aka":[]},{"iso":"TN","dial":"216","en":"Tunisia","es":"Túnez","aka":["Tunez"]},{"iso":"TR","dial":"90","en":"Turkey","es":"Turquía","aka":["Turquia"]},{"iso":"TM","dial":"993","en":"Turkmenistan","es":"Turkmenistán","aka":["Turkmenistan"]},{"iso":"TV","dial":"688","en":"Tuvalu","es":"Tuvalu","aka":[]},{"iso":"UG","dial":"256","en":"Uganda","es":"Uganda","aka":[]},{"iso":"UA","dial":"380","en":"Ukraine","es":"Ucrania","aka":[]},{"iso":"AE","dial":"971","en":"United Arab Emirates","es":"Emiratos Árabes Unidos","aka":["UAE","EAU","U.A.E.","Emirates","Emiratos","Emiratos Arabes Unidos","UAE","U.A.E"]},{"iso":"GB","dial":"44","en":"United Kingdom","es":"Reino Unido","aka":["UK","GB","Britain","Great Britain","Gran Bretaña","Gran Bretana","England","Inglaterra"]},{"iso":"US","dial":"1","en":"United States","es":"Estados Unidos","aka":["USA","US","EE.UU.","EE UU","EEUU","America","Estados Unidos de America"]},{"iso":"UY","dial":"598","en":"Uruguay","es":"Uruguay","aka":[]},{"iso":"UZ","dial":"998","en":"Uzbekistan","es":"Uzbekistán","aka":["Uzbekistan"]},{"iso":"VU","dial":"678","en":"Vanuatu","es":"Vanuatu","aka":[]},{"iso":"VA","dial":"379","en":"Vatican City","es":"Ciudad del Vaticano","aka":["Vaticano","Holy See"]},{"iso":"VE","dial":"58","en":"Venezuela","es":"Venezuela","aka":[]},{"iso":"VN","dial":"84","en":"Vietnam","es":"Vietnam","aka":[]},{"iso":"YE","dial":"967","en":"Yemen","es":"Yemen","aka":[]},{"iso":"ZM","dial":"260","en":"Zambia","es":"Zambia","aka":[]},{"iso":"ZW","dial":"263","en":"Zimbabwe","es":"Zimbabue","aka":[]},{"iso":"AX","dial":"358","en":"Åland Islands","es":"Islas Åland","aka":["Aland"]},{"iso":"AS","dial":"1684","en":"American Samoa","es":"Samoa Americana","aka":[]},{"iso":"AI","dial":"1264","en":"Anguilla","es":"Anguila","aka":[]},{"iso":"AW","dial":"297","en":"Aruba","es":"Aruba","aka":[]},{"iso":"BM","dial":"1441","en":"Bermuda","es":"Bermudas","aka":[]},{"iso":"BQ","dial":"599","en":"Caribbean Netherlands","es":"Caribe Neerlandés","aka":["Bonaire"]},{"iso":"VG","dial":"1284","en":"British Virgin Islands","es":"Islas Vírgenes Británicas","aka":["BVI"]},{"iso":"KY","dial":"1345","en":"Cayman Islands","es":"Islas Caimán","aka":["Caiman"]},{"iso":"CK","dial":"682","en":"Cook Islands","es":"Islas Cook","aka":[]},{"iso":"CW","dial":"599","en":"Curaçao","es":"Curazao","aka":["Curacao"]},{"iso":"FK","dial":"500","en":"Falkland Islands","es":"Islas Malvinas","aka":["Malvinas"]},{"iso":"FO","dial":"298","en":"Faroe Islands","es":"Islas Feroe","aka":["Feroe"]},{"iso":"GF","dial":"594","en":"French Guiana","es":"Guayana Francesa","aka":[]},{"iso":"PF","dial":"689","en":"French Polynesia","es":"Polinesia Francesa","aka":[]},{"iso":"GI","dial":"350","en":"Gibraltar","es":"Gibraltar","aka":[]},{"iso":"GL","dial":"299","en":"Greenland","es":"Groenlandia","aka":[]},{"iso":"GP","dial":"590","en":"Guadeloupe","es":"Guadalupe","aka":[]},{"iso":"GU","dial":"1671","en":"Guam","es":"Guam","aka":[]},{"iso":"GG","dial":"44","en":"Guernsey","es":"Guernsey","aka":[]},{"iso":"IM","dial":"44","en":"Isle of Man","es":"Isla de Man","aka":[]},{"iso":"JE","dial":"44","en":"Jersey","es":"Jersey","aka":[]},{"iso":"MQ","dial":"596","en":"Martinique","es":"Martinica","aka":[]},{"iso":"YT","dial":"262","en":"Mayotte","es":"Mayotte","aka":[]},{"iso":"MS","dial":"1664","en":"Montserrat","es":"Montserrat","aka":[]},{"iso":"NC","dial":"687","en":"New Caledonia","es":"Nueva Caledonia","aka":[]},{"iso":"NU","dial":"683","en":"Niue","es":"Niue","aka":[]},{"iso":"NF","dial":"672","en":"Norfolk Island","es":"Isla Norfolk","aka":[]},{"iso":"MP","dial":"1670","en":"Northern Mariana Islands","es":"Islas Marianas del Norte","aka":[]},{"iso":"RE","dial":"262","en":"Réunion","es":"Reunión","aka":["Reunion"]},{"iso":"BL","dial":"590","en":"Saint Barthélemy","es":"San Bartolomé","aka":["Saint Barthelemy","St Barts"]},{"iso":"SH","dial":"290","en":"Saint Helena","es":"Santa Elena","aka":[]},{"iso":"MF","dial":"590","en":"Saint Martin","es":"San Martín","aka":["Saint Martin"]},{"iso":"PM","dial":"508","en":"Saint Pierre and Miquelon","es":"San Pedro y Miquelón","aka":[]},{"iso":"SX","dial":"1721","en":"Sint Maarten","es":"Sint Maarten","aka":[]},{"iso":"GS","dial":"500","en":"South Georgia","es":"Georgia del Sur","aka":[]},{"iso":"TK","dial":"690","en":"Tokelau","es":"Tokelau","aka":[]},{"iso":"TC","dial":"1649","en":"Turks and Caicos Islands","es":"Islas Turcas y Caicos","aka":[]},{"iso":"VI","dial":"1340","en":"U.S. Virgin Islands","es":"Islas Vírgenes de los Estados Unidos","aka":["USVI"]},{"iso":"WF","dial":"681","en":"Wallis and Futuna","es":"Wallis y Futuna","aka":[]},{"iso":"EH","dial":"212","en":"Western Sahara","es":"Sáhara Occidental","aka":["Sahara"]}];

  var STR = {
    en: {
      search: "Search country",
      code: "Country code",
      noResults: "No matches"
    },
    es: {
      search: "Buscar país",
      code: "Prefijo del país",
      noResults: "Sin resultados"
    }
  };

  var byIso = {};
  COUNTRIES.forEach(function (c) { byIso[c.iso] = c; });
  var dialSorted = COUNTRIES.slice().sort(function (a, b) { return b.dial.length - a.dial.length; });

  function fold(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['\u2019\u2018`]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9+]+/g, " ")
      .trim();
  }

  function matches(c, q) {
    if (!q) return true;
    var hay = fold([c.en, c.es, c.iso, "+" + c.dial, c.dial].concat(c.aka || []).join(" "));
    return fold(q).split(/\s+/).every(function (p) { return hay.indexOf(p) !== -1; });
  }

  function flag(iso) {
    if (!iso || iso.length !== 2) return "";
    var a = iso.toUpperCase();
    return String.fromCodePoint(127397 + a.charCodeAt(0)) + String.fromCodePoint(127397 + a.charCodeAt(1));
  }

  function uiLang(root) {
    if (root && root.closest && root.closest(".community-form, [data-lang-lock='es']")) return "es";
    if (document.documentElement.lang === "es") return "es";
    return "en";
  }

  function t(root, key) {
    var pack = STR[uiLang(root)] || STR.en;
    return pack[key] || STR.en[key] || key;
  }

  function displayName(c, root) {
    return uiLang(root) === "es" ? c.es : c.en;
  }

  function guessIso() {
    try {
      var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "");
      if (/Dubai|Abu_Dhabi|Muscat|Qatar|Riyadh|Bahrain|Kuwait/i.test(tz)) return "AE";
    } catch (e) {}
    var langs = [];
    if (navigator.languages) langs = langs.concat(navigator.languages);
    if (navigator.language) langs.push(navigator.language);
    for (var i = 0; i < langs.length; i++) {
      var loc = String(langs[i] || "");
      var parts = loc.replace("_", "-").split("-");
      if (parts.length >= 2) {
        var region = parts[parts.length - 1].toUpperCase();
        if (region === "US") continue;
        if (region.length === 2 && byIso[region]) return region;
      }
    }
    return "AE";
  }

  function digitsAndPlus(s) {
    var t = String(s || "").trim();
    var out = "";
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (ch === "+" && out.length === 0) out += "+";
      else if (ch >= "0" && ch <= "9") out += ch;
    }
    return out;
  }

  function countryFromPlus(rest) {
    for (var i = 0; i < dialSorted.length; i++) {
      if (rest.indexOf(dialSorted[i].dial) === 0) return dialSorted[i];
    }
    return null;
  }

  function getE164(input) {
    if (!input) return "";
    var wrap = input.closest && input.closest(".phone-prefix");
    var iso = (wrap && wrap.getAttribute("data-iso")) || "AE";
    var country = byIso[iso] || byIso.AE;
    var raw = digitsAndPlus(input.value);
    if (!raw) return "";
    if (raw.indexOf("00") === 0 && raw.length > 4) raw = "+" + raw.slice(2);
    if (raw.charAt(0) === "+") {
      var rest = raw.slice(1);
      var match = countryFromPlus(rest);
      if (match) {
        var nat = rest.slice(match.dial.length).replace(/^0+/, "");
        return nat ? ("+" + match.dial + nat) : "";
      }
      rest = rest.replace(/^0+/, "");
      return rest ? ("+" + rest) : "";
    }
    var national = raw;
    if (national.indexOf(country.dial) === 0 && national.length > country.dial.length + 2) {
      national = national.slice(country.dial.length);
    }
    national = national.replace(/^0+/, "");
    if (!national) return "";
    return "+" + country.dial + national;
  }

  function syncCountryFromValue(input) {
    var raw = digitsAndPlus(input.value);
    if (raw.indexOf("00") === 0 && raw.length > 4) raw = "+" + raw.slice(2);
    if (raw.charAt(0) !== "+") return;
    var match = countryFromPlus(raw.slice(1));
    if (match) setCountry(input.closest(".phone-prefix"), match.iso, false);
  }

  var openWrap = null;

  function closePanel(wrap) {
    if (!wrap) wrap = openWrap;
    if (!wrap) return;
    var panel = wrap.querySelector(".phone-prefix__panel");
    var btn = wrap.querySelector(".phone-prefix__btn");
    if (panel) panel.hidden = true;
    wrap.classList.remove("is-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (openWrap === wrap) openWrap = null;
  }

  function setCountry(wrap, iso, focusInput) {
    var c = byIso[iso] || byIso.AE;
    wrap.setAttribute("data-iso", c.iso);
    var btn = wrap.querySelector(".phone-prefix__btn");
    if (btn) {
      btn.querySelector(".phone-prefix__flag").textContent = flag(c.iso);
      btn.querySelector(".phone-prefix__code").textContent = "+" + c.dial;
      btn.setAttribute("aria-label", t(wrap, "code") + ", " + displayName(c, wrap) + " +" + c.dial);
    }
    if (focusInput) {
      var input = wrap.querySelector("input[type=tel], input[name=phone], input[name=user_phone]");
      if (input) input.focus();
    }
  }

  function renderList(wrap, query) {
    var list = wrap.querySelector(".phone-prefix__list");
    if (!list) return;
    var hits = COUNTRIES.filter(function (c) { return matches(c, query); });
    var current = wrap.getAttribute("data-iso") || "AE";
    if (!hits.length) {
      list.innerHTML = '<li class="phone-prefix__empty">' + t(wrap, "noResults") + "</li>";
      return;
    }
    list.innerHTML = hits.map(function (c, i) {
      var sel = c.iso === current ? "true" : "false";
      return '<li><button type="button" class="phone-prefix__opt" role="option" data-iso="' +
        c.iso + '" id="' + wrap.id + "-opt-" + c.iso + '" aria-selected="' + sel + '">' +
        '<span class="phone-prefix__flag">' + flag(c.iso) + "</span>" +
        '<span class="phone-prefix__name">' + displayName(c, wrap) + "</span>" +
        '<span class="phone-prefix__dial">+' + c.dial + "</span></button></li>";
    }).join("");
  }

  function openPanel(wrap) {
    if (openWrap && openWrap !== wrap) closePanel(openWrap);
    var panel = wrap.querySelector(".phone-prefix__panel");
    var btn = wrap.querySelector(".phone-prefix__btn");
    var search = wrap.querySelector(".phone-prefix__search");
    panel.hidden = false;
    wrap.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    openWrap = wrap;
    search.value = "";
    search.setAttribute("placeholder", t(wrap, "search"));
    renderList(wrap, "");
    search.focus();
  }

  function enhance(input) {
    if (!input || input.closest(".phone-prefix")) return;
    if (input.type && input.type !== "tel" && input.getAttribute("type") !== "tel") {
      var idn = ((input.name || "") + " " + (input.id || "")).toLowerCase();
      if (!/(phone|tel|whatsapp|movil|móvil|telefono|teléfono)/i.test(idn)) return;
    }
    var wrap = document.createElement("div");
    wrap.className = "phone-prefix";
    wrap.id = "pp-" + (input.id || input.name || Math.random().toString(36).slice(2, 8));
    var parent = input.parentNode;
    parent.insertBefore(wrap, input);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "phone-prefix__btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", wrap.id + "-panel");
    btn.innerHTML = '<span class="phone-prefix__flag" aria-hidden="true"></span><span class="phone-prefix__code"></span><span class="phone-prefix__caret" aria-hidden="true">▾</span>';

    var panel = document.createElement("div");
    panel.className = "phone-prefix__panel";
    panel.id = wrap.id + "-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<label class="visually-hidden" for="' + wrap.id + '-search"></label>' +
      '<input class="phone-prefix__search" id="' + wrap.id + '-search" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-controls="' + wrap.id + '-list">' +
      '<ul class="phone-prefix__list" id="' + wrap.id + '-list" role="listbox"></ul>';

    wrap.appendChild(btn);
    wrap.appendChild(panel);
    wrap.appendChild(input);

    var startIso = guessIso();
    var raw = digitsAndPlus(input.value);
    if (raw.indexOf("00") === 0) raw = "+" + raw.slice(2);
    if (raw.charAt(0) === "+") {
      var already = countryFromPlus(raw.slice(1));
      if (already) startIso = already.iso;
    }
    setCountry(wrap, startIso, false);

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (wrap.classList.contains("is-open")) closePanel(wrap);
      else openPanel(wrap);
    });

    var search = panel.querySelector(".phone-prefix__search");
    search.addEventListener("input", function () { renderList(wrap, search.value); });
    search.addEventListener("keydown", function (e) {
      var opts = panel.querySelectorAll(".phone-prefix__opt");
      var current = panel.querySelector(".phone-prefix__opt[aria-selected='true']");
      var idx = Array.prototype.indexOf.call(opts, current);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!opts.length) return;
        var next = e.key === "ArrowDown" ? (idx + 1) % opts.length : (idx <= 0 ? opts.length - 1 : idx - 1);
        if (current) current.setAttribute("aria-selected", "false");
        opts[next].setAttribute("aria-selected", "true");
        opts[next].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (current) {
          setCountry(wrap, current.getAttribute("data-iso"), true);
          closePanel(wrap);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePanel(wrap);
        btn.focus();
      }
    });

    panel.addEventListener("click", function (e) {
      var opt = e.target.closest && e.target.closest(".phone-prefix__opt");
      if (!opt) return;
      e.preventDefault();
      setCountry(wrap, opt.getAttribute("data-iso"), true);
      closePanel(wrap);
    });

    input.addEventListener("input", function () { syncCountryFromValue(input); });
    input.addEventListener("blur", function () { syncCountryFromValue(input); });
  }

  function isPhoneInput(el) {
    if (!el || el.tagName !== "INPUT") return false;
    if ((el.getAttribute("type") || "").toLowerCase() === "tel") return true;
    var idn = ((el.name || "") + " " + (el.id || "")).toLowerCase();
    return /(phone|tel|whatsapp|movil|móvil|telefono|teléfono)/i.test(idn);
  }

  function enhanceAll(root) {
    (root || document).querySelectorAll("input").forEach(function (el) {
      if (isPhoneInput(el)) enhance(el);
    });
  }

  document.addEventListener("click", function (e) {
    if (openWrap && !openWrap.contains(e.target)) closePanel(openWrap);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openWrap) closePanel(openWrap);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { enhanceAll(document); });
  } else {
    enhanceAll(document);
  }

  var obs = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes && m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (isPhoneInput(n)) enhance(n);
        else if (n.querySelectorAll) enhanceAll(n);
      });
    });
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });

  window.jmPhone = {
    enhanceAll: enhanceAll,
    getE164: getE164,
    countries: COUNTRIES,
    matches: matches,
    fold: fold
  };
})();
