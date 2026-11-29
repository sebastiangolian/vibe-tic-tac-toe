// UI texts for every supported language. Each language must define exactly the same keys as
// the default one; "{name}" placeholders are filled in by Translator.translate.
export const DEFAULT_LANGUAGE = "en";

export const TRANSLATIONS = Object.freeze({
  en: Object.freeze({
    languageName: "English",
    title: "Tic-Tac-Toe",
    newGame: "New Game",
    language: "Language",
    turn: "{mark}'s turn",
    win: "{mark} wins!",
    draw: "It's a draw!",
  }),
  pl: Object.freeze({
    languageName: "Polski",
    title: "Kółko i krzyżyk",
    newGame: "Nowa gra",
    language: "Język",
    turn: "Ruch: {mark}",
    win: "Wygrywa {mark}!",
    draw: "Remis!",
  }),
  es: Object.freeze({
    languageName: "Español",
    title: "Tres en raya",
    newGame: "Nueva partida",
    language: "Idioma",
    turn: "Turno de {mark}",
    win: "¡Gana {mark}!",
    draw: "¡Empate!",
  }),
});
