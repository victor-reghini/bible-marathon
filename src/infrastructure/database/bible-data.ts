import type { BibleBook, CanonType } from "@/domain/entities/bible";

export const BIBLE_BOOKS_SEED: BibleBook[] = [
  // Pentateuco (1-5)
  { id: "gen", orderIndex: 1, name: "Gênesis", abbrev: "Gn", testament: "old", chaptersProtestant: 50, chaptersCatholic: 50, isDeuterocanonical: false },
  { id: "exo", orderIndex: 2, name: "Êxodo", abbrev: "Êx", testament: "old", chaptersProtestant: 40, chaptersCatholic: 40, isDeuterocanonical: false },
  { id: "lev", orderIndex: 3, name: "Levítico", abbrev: "Lv", testament: "old", chaptersProtestant: 27, chaptersCatholic: 27, isDeuterocanonical: false },
  { id: "num", orderIndex: 4, name: "Números", abbrev: "Nm", testament: "old", chaptersProtestant: 36, chaptersCatholic: 36, isDeuterocanonical: false },
  { id: "deu", orderIndex: 5, name: "Deuteronômio", abbrev: "Dt", testament: "old", chaptersProtestant: 34, chaptersCatholic: 34, isDeuterocanonical: false },

  // Históricos (6-19, incluindo Tobias e Judite em católico)
  { id: "jos", orderIndex: 6, name: "Josué", abbrev: "Js", testament: "old", chaptersProtestant: 24, chaptersCatholic: 24, isDeuterocanonical: false },
  { id: "jdg", orderIndex: 7, name: "Juízes", abbrev: "Jz", testament: "old", chaptersProtestant: 21, chaptersCatholic: 21, isDeuterocanonical: false },
  { id: "rut", orderIndex: 8, name: "Rute", abbrev: "Rt", testament: "old", chaptersProtestant: 4, chaptersCatholic: 4, isDeuterocanonical: false },
  { id: "1sa", orderIndex: 9, name: "1 Samuel", abbrev: "1Sm", testament: "old", chaptersProtestant: 31, chaptersCatholic: 31, isDeuterocanonical: false },
  { id: "2sa", orderIndex: 10, name: "2 Samuel", abbrev: "2Sm", testament: "old", chaptersProtestant: 24, chaptersCatholic: 24, isDeuterocanonical: false },
  { id: "1ki", orderIndex: 11, name: "1 Reis", abbrev: "1Rs", testament: "old", chaptersProtestant: 22, chaptersCatholic: 22, isDeuterocanonical: false },
  { id: "2ki", orderIndex: 12, name: "2 Reis", abbrev: "2Rs", testament: "old", chaptersProtestant: 25, chaptersCatholic: 25, isDeuterocanonical: false },
  { id: "1ch", orderIndex: 13, name: "1 Crônicas", abbrev: "1Cr", testament: "old", chaptersProtestant: 29, chaptersCatholic: 29, isDeuterocanonical: false },
  { id: "2ch", orderIndex: 14, name: "2 Crônicas", abbrev: "2Cr", testament: "old", chaptersProtestant: 36, chaptersCatholic: 36, isDeuterocanonical: false },
  { id: "ezr", orderIndex: 15, name: "Esdras", abbrev: "Ed", testament: "old", chaptersProtestant: 10, chaptersCatholic: 10, isDeuterocanonical: false },
  { id: "neh", orderIndex: 16, name: "Neemias", abbrev: "Ne", testament: "old", chaptersProtestant: 13, chaptersCatholic: 13, isDeuterocanonical: false },
  { id: "tob", orderIndex: 17, name: "Tobias", abbrev: "Tb", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 14, isDeuterocanonical: true },
  { id: "jdt", orderIndex: 18, name: "Judite", abbrev: "Jt", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 16, isDeuterocanonical: true },
  { id: "est", orderIndex: 19, name: "Ester", abbrev: "Et", testament: "old", chaptersProtestant: 10, chaptersCatholic: 10, isDeuterocanonical: false },
  { id: "1ma", orderIndex: 20, name: "1 Macabeus", abbrev: "1Mc", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 16, isDeuterocanonical: true },
  { id: "2ma", orderIndex: 21, name: "2 Macabeus", abbrev: "2Mc", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 15, isDeuterocanonical: true },

  // Poéticos e Sapienciais (22-28)
  { id: "job", orderIndex: 22, name: "Jó", abbrev: "Jó", testament: "old", chaptersProtestant: 42, chaptersCatholic: 42, isDeuterocanonical: false },
  { id: "psa", orderIndex: 23, name: "Salmos", abbrev: "Sl", testament: "old", chaptersProtestant: 150, chaptersCatholic: 150, isDeuterocanonical: false },
  { id: "pro", orderIndex: 24, name: "Provérbios", abbrev: "Pv", testament: "old", chaptersProtestant: 31, chaptersCatholic: 31, isDeuterocanonical: false },
  { id: "ecc", orderIndex: 25, name: "Eclesiastes", abbrev: "Ec", testament: "old", chaptersProtestant: 12, chaptersCatholic: 12, isDeuterocanonical: false },
  { id: "sng", orderIndex: 26, name: "Cântico dos Cânticos", abbrev: "Ct", testament: "old", chaptersProtestant: 8, chaptersCatholic: 8, isDeuterocanonical: false },
  { id: "wis", orderIndex: 27, name: "Sabedoria", abbrev: "Sb", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 19, isDeuterocanonical: true },
  { id: "sir", orderIndex: 28, name: "Eclesiástico", abbrev: "Eclo", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 51, isDeuterocanonical: true },

  // Profetas Maiores (29-34)
  { id: "isa", orderIndex: 29, name: "Isaías", abbrev: "Is", testament: "old", chaptersProtestant: 66, chaptersCatholic: 66, isDeuterocanonical: false },
  { id: "jer", orderIndex: 30, name: "Jeremias", abbrev: "Jr", testament: "old", chaptersProtestant: 52, chaptersCatholic: 52, isDeuterocanonical: false },
  { id: "lam", orderIndex: 31, name: "Lamentações", abbrev: "Lm", testament: "old", chaptersProtestant: 5, chaptersCatholic: 5, isDeuterocanonical: false },
  { id: "bar", orderIndex: 32, name: "Baruc", abbrev: "Br", testament: "deuterocanonical", chaptersProtestant: 0, chaptersCatholic: 6, isDeuterocanonical: true },
  { id: "ezk", orderIndex: 33, name: "Ezequiel", abbrev: "Ez", testament: "old", chaptersProtestant: 48, chaptersCatholic: 48, isDeuterocanonical: false },
  { id: "dan", orderIndex: 34, name: "Daniel", abbrev: "Dn", testament: "old", chaptersProtestant: 12, chaptersCatholic: 14, isDeuterocanonical: false },

  // Profetas Menores (35-46)
  { id: "hos", orderIndex: 35, name: "Oséias", abbrev: "Os", testament: "old", chaptersProtestant: 14, chaptersCatholic: 14, isDeuterocanonical: false },
  { id: "jol", orderIndex: 36, name: "Joel", abbrev: "Jl", testament: "old", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "amo", orderIndex: 37, name: "Amós", abbrev: "Am", testament: "old", chaptersProtestant: 9, chaptersCatholic: 9, isDeuterocanonical: false },
  { id: "oba", orderIndex: 38, name: "Obadias", abbrev: "Ob", testament: "old", chaptersProtestant: 1, chaptersCatholic: 1, isDeuterocanonical: false },
  { id: "jon", orderIndex: 39, name: "Jonas", abbrev: "Jn", testament: "old", chaptersProtestant: 4, chaptersCatholic: 4, isDeuterocanonical: false },
  { id: "mic", orderIndex: 40, name: "Miqueias", abbrev: "Mq", testament: "old", chaptersProtestant: 7, chaptersCatholic: 7, isDeuterocanonical: false },
  { id: "nam", orderIndex: 41, name: "Naum", abbrev: "Na", testament: "old", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "hab", orderIndex: 42, name: "Habacuque", abbrev: "Hc", testament: "old", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "zep", orderIndex: 43, name: "Sofonias", abbrev: "Sf", testament: "old", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "hag", orderIndex: 44, name: "Ageu", abbrev: "Ag", testament: "old", chaptersProtestant: 2, chaptersCatholic: 2, isDeuterocanonical: false },
  { id: "zec", orderIndex: 45, name: "Zacarias", abbrev: "Zc", testament: "old", chaptersProtestant: 14, chaptersCatholic: 14, isDeuterocanonical: false },
  { id: "mal", orderIndex: 46, name: "Malaquias", abbrev: "Ml", testament: "old", chaptersProtestant: 4, chaptersCatholic: 4, isDeuterocanonical: false },

  // Novo Testamento (47-73)
  { id: "mat", orderIndex: 47, name: "Mateus", abbrev: "Mt", testament: "new", chaptersProtestant: 28, chaptersCatholic: 28, isDeuterocanonical: false },
  { id: "mrk", orderIndex: 48, name: "Marcos", abbrev: "Mc", testament: "new", chaptersProtestant: 16, chaptersCatholic: 16, isDeuterocanonical: false },
  { id: "luk", orderIndex: 49, name: "Lucas", abbrev: "Lc", testament: "new", chaptersProtestant: 24, chaptersCatholic: 24, isDeuterocanonical: false },
  { id: "jhn", orderIndex: 50, name: "João", abbrev: "Jo", testament: "new", chaptersProtestant: 21, chaptersCatholic: 21, isDeuterocanonical: false },
  { id: "act", orderIndex: 51, name: "Atos", abbrev: "At", testament: "new", chaptersProtestant: 28, chaptersCatholic: 28, isDeuterocanonical: false },
  { id: "rom", orderIndex: 52, name: "Romanos", abbrev: "Rm", testament: "new", chaptersProtestant: 16, chaptersCatholic: 16, isDeuterocanonical: false },
  { id: "1co", orderIndex: 53, name: "1 Coríntios", abbrev: "1Co", testament: "new", chaptersProtestant: 16, chaptersCatholic: 16, isDeuterocanonical: false },
  { id: "2co", orderIndex: 54, name: "2 Coríntios", abbrev: "2Co", testament: "new", chaptersProtestant: 13, chaptersCatholic: 13, isDeuterocanonical: false },
  { id: "gal", orderIndex: 55, name: "Gálatas", abbrev: "Gl", testament: "new", chaptersProtestant: 6, chaptersCatholic: 6, isDeuterocanonical: false },
  { id: "eph", orderIndex: 56, name: "Efésios", abbrev: "Ef", testament: "new", chaptersProtestant: 6, chaptersCatholic: 6, isDeuterocanonical: false },
  { id: "php", orderIndex: 57, name: "Filipenses", abbrev: "Fp", testament: "new", chaptersProtestant: 4, chaptersCatholic: 4, isDeuterocanonical: false },
  { id: "col", orderIndex: 58, name: "Colossenses", abbrev: "Cl", testament: "new", chaptersProtestant: 4, chaptersCatholic: 4, isDeuterocanonical: false },
  { id: "1th", orderIndex: 59, name: "1 Tessalonicenses", abbrev: "1Ts", testament: "new", chaptersProtestant: 5, chaptersCatholic: 5, isDeuterocanonical: false },
  { id: "2th", orderIndex: 60, name: "2 Tessalonicenses", abbrev: "2Ts", testament: "new", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "1ti", orderIndex: 61, name: "1 Timóteo", abbrev: "1Tm", testament: "new", chaptersProtestant: 6, chaptersCatholic: 6, isDeuterocanonical: false },
  { id: "2ti", orderIndex: 62, name: "2 Timóteo", abbrev: "2Tm", testament: "new", chaptersProtestant: 4, chaptersCatholic: 4, isDeuterocanonical: false },
  { id: "tit", orderIndex: 63, name: "Tito", abbrev: "Tt", testament: "new", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "phm", orderIndex: 64, name: "Filemom", abbrev: "Fm", testament: "new", chaptersProtestant: 1, chaptersCatholic: 1, isDeuterocanonical: false },
  { id: "heb", orderIndex: 65, name: "Hebreus", abbrev: "Hb", testament: "new", chaptersProtestant: 13, chaptersCatholic: 13, isDeuterocanonical: false },
  { id: "jas", orderIndex: 66, name: "Tiago", abbrev: "Tg", testament: "new", chaptersProtestant: 5, chaptersCatholic: 5, isDeuterocanonical: false },
  { id: "1pe", orderIndex: 67, name: "1 Pedro", abbrev: "1Pe", testament: "new", chaptersProtestant: 5, chaptersCatholic: 5, isDeuterocanonical: false },
  { id: "2pe", orderIndex: 68, name: "2 Pedro", abbrev: "2Pe", testament: "new", chaptersProtestant: 3, chaptersCatholic: 3, isDeuterocanonical: false },
  { id: "1jn", orderIndex: 69, name: "1 João", abbrev: "1Jo", testament: "new", chaptersProtestant: 5, chaptersCatholic: 5, isDeuterocanonical: false },
  { id: "2jn", orderIndex: 70, name: "2 João", abbrev: "2Jo", testament: "new", chaptersProtestant: 1, chaptersCatholic: 1, isDeuterocanonical: false },
  { id: "3jn", orderIndex: 71, name: "3 João", abbrev: "3Jo", testament: "new", chaptersProtestant: 1, chaptersCatholic: 1, isDeuterocanonical: false },
  { id: "jud", orderIndex: 72, name: "Judas", abbrev: "Jd", testament: "new", chaptersProtestant: 1, chaptersCatholic: 1, isDeuterocanonical: false },
  { id: "rev", orderIndex: 73, name: "Apocalipse", abbrev: "Ap", testament: "new", chaptersProtestant: 22, chaptersCatholic: 22, isDeuterocanonical: false },
];

export interface TranslationSeedItem {
  code: string;
  name: string;
  language: string;
  canonType: CanonType;
}

export const BIBLE_TRANSLATIONS_SEED: TranslationSeedItem[] = [
  // Português (pt-BR)
  { code: "NVI", name: "Nova Versão Internacional", language: "pt-BR", canonType: "protestant_66" },
  { code: "NVT", name: "Nova Versão Transformadora", language: "pt-BR", canonType: "protestant_66" },
  { code: "A21", name: "Almeida Século 21", language: "pt-BR", canonType: "protestant_66" },
  { code: "ARA", name: "Almeida Revista e Atualizada", language: "pt-BR", canonType: "protestant_66" },
  { code: "ARC", name: "Almeida Revista e Corrigida", language: "pt-BR", canonType: "protestant_66" },
  { code: "NAA", name: "Nova Almeida Atualizada", language: "pt-BR", canonType: "protestant_66" },
  { code: "ACF", name: "Almeida Corrigida Fiel", language: "pt-BR", canonType: "protestant_66" },
  { code: "KJA", name: "King James Atualizada", language: "pt-BR", canonType: "protestant_66" },
  { code: "NTLH", name: "Nova Tradução na Linguagem de Hoje", language: "pt-BR", canonType: "protestant_66" },
  { code: "VFL", name: "Versão Fácil de Ler", language: "pt-BR", canonType: "protestant_66" },
  { code: "NBV", name: "Nova Bíblia Viva", language: "pt-BR", canonType: "protestant_66" },
  { code: "TB", name: "Tradução Brasileira", language: "pt-BR", canonType: "protestant_66" },
  { code: "BJ", name: "Bíblia de Jerusalém", language: "pt-BR", canonType: "catholic_73" },
  { code: "AM", name: "Bíblia Ave Maria", language: "pt-BR", canonType: "catholic_73" },
  { code: "CNBB", name: "Tradução Oficial da CNBB", language: "pt-BR", canonType: "catholic_73" },
  { code: "BP", name: "Bíblia Pastoral", language: "pt-BR", canonType: "catholic_73" },
  { code: "TEB", name: "Tradução Ecumênica da Bíblia", language: "pt-BR", canonType: "catholic_73" },

  // Inglês (en)
  { code: "ESV", name: "English Standard Version", language: "en", canonType: "protestant_66" },
  { code: "NIV", name: "New International Version", language: "en", canonType: "protestant_66" },
  { code: "KJV", name: "King James Version", language: "en", canonType: "protestant_66" },
  { code: "NKJV", name: "New King James Version", language: "en", canonType: "protestant_66" },
  { code: "NLT", name: "New Living Translation", language: "en", canonType: "protestant_66" },
  { code: "NASB", name: "New American Standard Bible", language: "en", canonType: "protestant_66" },
  { code: "CSB", name: "Christian Standard Bible", language: "en", canonType: "protestant_66" },
  { code: "NRSVCE", name: "New Revised Standard Version Catholic Edition", language: "en", canonType: "catholic_73" },
  { code: "NABRE", name: "New American Bible Revised Edition", language: "en", canonType: "catholic_73" },

  // Espanhol (es)
  { code: "RVR60", name: "Reina-Valera 1960", language: "es", canonType: "protestant_66" },
  { code: "NVI-ES", name: "Nueva Versión Internacional", language: "es", canonType: "protestant_66" },
  { code: "NTV", name: "Nueva Traducción Viviente", language: "es", canonType: "protestant_66" },
  { code: "LBLA", name: "La Biblia de las Américas", language: "es", canonType: "protestant_66" },
  { code: "DHH", name: "Dios Habla Hoy", language: "es", canonType: "catholic_73" },
  { code: "BJ-ES", name: "Biblia de Jerusalén", language: "es", canonType: "catholic_73" },

  // Italiano (it)
  { code: "CEI", name: "Conferenza Episcopale Italiana (2008)", language: "it", canonType: "catholic_73" },
  { code: "NR06", name: "Nuova Riveduta 2006", language: "it", canonType: "protestant_66" },
  { code: "LND", name: "La Nuova Diodati", language: "it", canonType: "protestant_66" },
  { code: "TILC", name: "Traduzione Interconfessionale in Lingua Corrente", language: "it", canonType: "catholic_73" },

  // Francês (fr)
  { code: "LSG", name: "Louis Segond 1910", language: "fr", canonType: "protestant_66" },
  { code: "SG21", name: "Segond 21", language: "fr", canonType: "protestant_66" },
  { code: "BDS", name: "La Bible du Semeur", language: "fr", canonType: "protestant_66" },
  { code: "TOB", name: "Traduction Œcuménique de la Bible", language: "fr", canonType: "catholic_73" },
  { code: "BFC", name: "Bible en Français Courant", language: "fr", canonType: "catholic_73" },
  { code: "BJ-FR", name: "Bible de Jérusalem", language: "fr", canonType: "catholic_73" },
];
