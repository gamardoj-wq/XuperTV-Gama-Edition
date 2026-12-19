"use strict";

/*
 * Curación del catálogo Xtream.
 *
 * Oculta las categorías y contenidos en turco, árabe, hindi/india, francés,
 * chino y japonés, salvo que la categoría o el título indiquen subtítulos
 * en español. Conserva siempre las categorías en español o latino.
 *
 * No borra nada del panel IPTV: solo filtra lo que devuelve el servicio local.
 */

var SPANISH_RE = /(?:^| )(es|esp|spa|spain|spanish|espana|espanol|espanola|espanoles|espanolas|castellano|castellana|latino|latina|latinos|latinas|latin|latam|latinoamerica|latinoamericano|latinoamericana|hispano|hispana|hispanos|hispanas|mexico|mexicana|mexicano|mexicanas|mexicanos|argentin|argentina|argentino|argentinas|argentinos|chile|chilena|chileno|chilenas|chilenos|colombia|colombiana|colombiano|colombianas|colombianos|peru|peruana|peruano|peruanas|peruanos|venezuela|venezolana|venezolano|venezolanas|venezolanos|uruguay|uruguaya|uruguayo|uruguayas|uruguayos|paraguay|paraguaya|paraguayo|paraguayas|paraguayos|ecuador|ecuatoriana|ecuatoriano|ecuatorianas|ecuatorianos|bolivia|boliviana|boliviano|bolivianas|bolivianos|cuba|cubana|cubano|cubanas|cubanos|dominicana|dominicano|dominicanas|dominicanos|puertorriquena|puertorriqueno|puertorriquenas|puertorriquenos|centroamerica|centroamericana|centroamericano|hondurena|hondureno|guatemalteca|guatemalteco|salvadorena|salvadoreno|nicaraguense|costarricense|panamena|panameno|caribena|caribeno|televisa|telemundo|univision|caracol|telefe|azteca|vose)(?= |$)/;

var SPANISH_SUB_RE = /(?:^| )(subtitulad[oa]s?|subtitulos?|subtitulo|vose|version original subtitulada|audio espanol|doblada? al espanol|sub espanol|sub espanola|sub espanoles|sub latino|sub latina|sub castellano|sub esp|sub es|sub lat|sub spa|espanol subtitulad[oa]s?|castellano subtitulad[oa]s?)(?= |$)/;

var TOKENS_BY_GROUP = {
  turco: ["tr", "tur", "turk", "turks", "turkiye", "turkish", "turkce", "turkcesi", "turco", "turca", "turcos", "turcas", "turquia", "yerli", "yesilcam", "dublaj", "diziler", "filmler", "belgesel"],
  arabe: ["ar", "ara", "arab", "arabs", "arabe", "arabes", "arabic", "arabia", "arabian", "arabie", "arabiya", "arabiyah"],
  india: ["ind", "india", "indian", "indians", "hindi", "hindis", "bollywood", "tollywood", "kollywood", "sandalwood", "tamil", "telugu", "malayalam", "kannada", "kannad", "punjabi", "marathi", "gujarati", "gujrati", "gujarti", "bhojpuri", "bangla", "bengali", "odia", "oriya", "assamese", "kashmiri", "sindhi", "rajasthani", "haryanvi", "maithili", "sanskrit", "urdu", "urdo", "desi"],
  frances: ["fr", "fra", "french", "francais", "francaise", "francaises", "francophone", "francophones", "france", "frances", "francesa", "franceses", "francesas", "quebec", "quebecois", "quebecoise", "quebecoises", "vostfr", "vff", "vfq", "vf", "suisse", "belgique", "romand", "romande"],
  chino: ["cn", "china", "chinese", "chinois", "chinoise", "chino", "chinos", "chinas", "chines", "chinesa", "chineses", "chinesas", "mandarin", "mandarim", "cantones", "cantonese", "canton", "putonghua"],
  japones: ["jp", "jpn", "japan", "japanese", "japon", "japones", "japonesa", "japonesas", "japoneses", "nippon", "nihon", "nippongo"]
};

var ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
var JAPANESE_SCRIPT_RE = /[\u3040-\u30FF\u31F0-\u31FF]/;
var CJK_SCRIPT_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
var INDIC_SCRIPT_RE = /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/;
var JAPANESE_TEXT_RE = /日本語|日本|にほん|にっぽん|ジャパン/;
var CHINESE_TEXT_RE = /中文|中国|中國|华语|華語|国语|國語|普通话|普通話|粵語|粤语/;

function normalize(value) {
  var text = String(value == null ? "" : value);
  try {
    text = text.normalize("NFKC");
  } catch (e) {}
  try {
    text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch (e) {}
  return text.replace(/ı/g, "i").replace(/İ/g, "i").replace(/ß/g, "ss").toLowerCase();
}

function paddedText(value) {
  var text = normalize(value);
  try {
    text = text.replace(new RegExp("[^\\p{L}\\p{N}]+", "gu"), " ").trim();
  } catch (e) {
    text = text.replace(/[^a-z0-9]+/g, " ").trim();
  }
  return text ? " " + text + " " : " ";
}

function hasToken(padded, tokens) {
  for (var i = 0; i < tokens.length; i++) {
    if (padded.indexOf(" " + tokens[i] + " ") >= 0) return true;
  }
  return false;
}

function hasIndiaCode(value) {
  var text = normalize(value);
  if (/^\s*[\[\(|┃]*\s*in\s*(?:[\]\)|┃‖▎\-–:]|$)/.test(text)) return true;
  if (/\|\s*in\s*(?=[|‖┃▎\-–:])/.test(text)) return true;
  return false;
}

function isSpanish(value) {
  var pad = paddedText(value);
  return SPANISH_RE.test(pad);
}

function hasSpanishSubtitles(value) {
  var pad = paddedText(value);
  return SPANISH_SUB_RE.test(pad);
}

function blockedGroupForText(value) {
  var text = normalize(value);
  var pad = paddedText(value);
  if (hasToken(pad, TOKENS_BY_GROUP.turco)) return "turco";
  if (hasToken(pad, TOKENS_BY_GROUP.arabe) || ARABIC_SCRIPT_RE.test(text)) return "arabe";
  if (hasIndiaCode(value) || hasToken(pad, TOKENS_BY_GROUP.india)) return "india";
  if (hasToken(pad, TOKENS_BY_GROUP.frances)) return "frances";
  if (hasToken(pad, TOKENS_BY_GROUP.chino) || CHINESE_TEXT_RE.test(text)) return "chino";
  if (hasToken(pad, TOKENS_BY_GROUP.japones) || JAPANESE_SCRIPT_RE.test(text) || JAPANESE_TEXT_RE.test(text)) return "japones";
  if (CJK_SCRIPT_RE.test(text)) return "chino";
  if (INDIC_SCRIPT_RE.test(text)) return "india";
  return "";
}

function isBlockedCategory(name) {
  if (isSpanish(name)) return false;
  if (hasSpanishSubtitles(name)) return false;
  return !!blockedGroupForText(name);
}

function isBlockedTitle(name) {
  if (hasSpanishSubtitles(name)) return false;
  var text = normalize(name);
  if (ARABIC_SCRIPT_RE.test(text)) return true;
  if (JAPANESE_SCRIPT_RE.test(text) || JAPANESE_TEXT_RE.test(text)) return true;
  if (CJK_SCRIPT_RE.test(text)) return true;
  if (INDIC_SCRIPT_RE.test(text)) return true;
  return false;
}

function filterCategories(categories) {
  if (!Array.isArray(categories)) return [];
  return categories.filter(function (category) {
    return !isBlockedCategory(category && (category.name || category.category_name));
  });
}

function blockedCategoryIds(categories) {
  var blocked = {};
  if (!Array.isArray(categories)) return blocked;
  categories.forEach(function (category) {
    if (!category) return;
    var id = category.id !== undefined ? category.id : category.category_id;
    var name = category.name !== undefined ? category.name : category.category_name;
    if (id !== undefined && id !== null && isBlockedCategory(name)) blocked[String(id)] = true;
  });
  return blocked;
}

module.exports = {
  normalize: normalize,
  isSpanish: isSpanish,
  hasSpanishSubtitles: hasSpanishSubtitles,
  blockedGroupForText: blockedGroupForText,
  isBlockedCategory: isBlockedCategory,
  isBlockedTitle: isBlockedTitle,
  filterCategories: filterCategories,
  blockedCategoryIds: blockedCategoryIds
};
