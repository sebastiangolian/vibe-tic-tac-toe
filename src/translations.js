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
    boardLabel: "Game board",
    boardHelp:
      "Use the arrow keys to move between cells, Home and End to jump to the start or end of a row, and Enter or Space to place your mark.",
    cell: "Row {row}, column {column}, {content}",
    winningCell: "Row {row}, column {column}, {content}, winning line",
    emptyCell: "empty",
  }),
  pl: Object.freeze({
    languageName: "Polski",
    title: "Kółko i krzyżyk",
    newGame: "Nowa gra",
    language: "Język",
    turn: "Ruch: {mark}",
    win: "Wygrywa {mark}!",
    draw: "Remis!",
    boardLabel: "Plansza gry",
    boardHelp:
      "Strzałkami przechodzisz między polami, klawiszami Home i End na początek lub koniec wiersza, a klawiszem Enter lub spacją stawiasz swój znak.",
    cell: "Wiersz {row}, kolumna {column}, {content}",
    winningCell: "Wiersz {row}, kolumna {column}, {content}, linia zwycięska",
    emptyCell: "puste",
  }),
  es: Object.freeze({
    languageName: "Español",
    title: "Tres en raya",
    newGame: "Nueva partida",
    language: "Idioma",
    turn: "Turno de {mark}",
    win: "¡Gana {mark}!",
    draw: "¡Empate!",
    boardLabel: "Tablero de juego",
    boardHelp:
      "Usa las flechas para moverte entre las casillas, Inicio y Fin para ir al principio o al final de una fila, e Intro o Espacio para colocar tu marca.",
    cell: "Fila {row}, columna {column}, {content}",
    winningCell: "Fila {row}, columna {column}, {content}, línea ganadora",
    emptyCell: "vacía",
  }),
});
