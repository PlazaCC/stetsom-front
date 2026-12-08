import { defineBasicExtension } from "prosekit/basic";
import { defineMarkAttr, union } from "prosekit/core";
import { defineHorizontalRule } from "prosekit/extensions/horizontal-rule";
import { definePlaceholder } from "prosekit/extensions/placeholder";

/**
 * Rich-text extension for legal pages with library document links.
 */
export function defineLegalExtension(placeholder: string) {
  return union(
    defineBasicExtension(),
    defineMarkAttr({
      type: "link",
      attr: "libraryId",
      default: "",
      toDOM: (value) => (value ? ["data-library-id", value] : undefined),
      parseDOM: (node) => node.getAttribute("data-library-id") ?? "",
    }),
    defineHorizontalRule(),
    definePlaceholder({ placeholder }),
  );
}

export type LegalExtension = ReturnType<typeof defineLegalExtension>;
