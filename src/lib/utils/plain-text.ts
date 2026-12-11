const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function findTagEnd(value: string, start: number): number {
  let index = start + 1;
  if (value.startsWith("!--", index)) {
    const commentEnd = value.indexOf("-->", index + 3);
    return commentEnd < 0 ? -1 : commentEnd + 2;
  }

  if (value[index] === "!") index += 1;
  else if (value[index] === "/") index += 1;

  if (!/[a-z]/i.test(value[index] ?? "")) return -1;

  let quote = "";
  for (; index < value.length; index += 1) {
    const character = value[index];
    if (quote) {
      if (character === quote) quote = "";
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === ">") {
      return index;
    }
  }

  return -1;
}

export function stripHtmlTags(value: string): string {
  let output = "";
  let index = 0;
  while (index < value.length) {
    if (value[index] === "<") {
      const tagEnd = findTagEnd(value, index);
      if (tagEnd >= 0) {
        output += " ";
        index = tagEnd + 1;
        continue;
      }
    }
    output += value[index];
    index += 1;
  }
  return output;
}

/**
 * Turns the entities the API's HTML sanitizer writes into a plain-text field
 * (`A & B` is stored as `A &amp; B`) back into characters, so the text can be
 * rendered as a React text node or edited in a textarea. One pass, so an
 * escaped entity like `&amp;lt;` decodes to `&lt;`, not `<`.
 */
export function decodeHtmlEntities(text: string | null | undefined): string {
  if (!text) return "";
  return text.replace(
    /&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi,
    (match, dec?: string, hex?: string, name?: string) => {
      if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? match;
      const code = dec ? Number(dec) : Number.parseInt(hex!, 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    },
  );
}
