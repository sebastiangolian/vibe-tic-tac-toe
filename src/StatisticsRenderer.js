// Draws game statistics as a description list of labelled counts, e.g. "X wins: 3".
// The caller decides the labels, so this renderer knows nothing about game modes.
export class StatisticsRenderer {
  #listElement;

  /** @param {HTMLDListElement} listElement */
  constructor(listElement) {
    this.#listElement = listElement;
  }

  /** @param {{ label: string, value: number }[]} entries */
  render(entries) {
    const groups = entries.map(({ label, value }) => {
      const group = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = String(value);
      group.append(term, description);
      return group;
    });

    this.#listElement.replaceChildren(...groups);
  }
}
