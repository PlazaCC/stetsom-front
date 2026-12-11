import { describe, expect, it } from "vitest";
import {
  escapeTarget,
  parseEditorTarget,
  sectionToTarget,
  selectionMatches,
  targetLabel,
  targetToSection,
} from "./editor-target";

describe("editor target protocol", () => {
  it("parses supported preview selectors and ignores unknown values", () => {
    expect(parseEditorTarget(null)).toBeNull();
    expect(parseEditorTarget("block:hero")).toEqual({
      kind: "block",
      blockId: "hero",
    });
    expect(parseEditorTarget("specs:v1:g1:a1")).toEqual({
      kind: "specs",
      variationId: "v1",
      groupId: "g1",
      attributeId: "a1",
    });
    expect(parseEditorTarget("specs:")).toEqual({
      kind: "specs",
      variationId: undefined,
      groupId: undefined,
      attributeId: undefined,
    });
    expect(parseEditorTarget("files:MANUAL")).toEqual({
      kind: "files",
      fileType: "MANUAL",
    });
    expect(parseEditorTarget("files:UNKNOWN")).toBeNull();
    expect(parseEditorTarget("highlights")).toEqual({ kind: "specs" });
    expect(parseEditorTarget("other")).toBeNull();
  });

  it("maps sections, labels, and selections across drill-in targets", () => {
    expect(sectionToTarget("publish")).toEqual({ kind: "publish" });
    expect(targetToSection({ kind: "addBlock", index: 3 })).toBe("blocks");
    expect(targetLabel({ kind: "general", field: "title" })).toBe("Título");
    expect(targetLabel({ kind: "general" })).toBe("Dados gerais");
    expect(targetLabel({ kind: "specs", attributeId: "a" })).toBe(
      "Atributo técnico",
    );
    expect(targetLabel({ kind: "specs" })).toBe("Especificações");
    expect(targetLabel({ kind: "files" })).toBe("Arquivos");
    expect(targetLabel({ kind: "publish" })).toBe("Publicação");
    expect(targetLabel({ kind: "blocks" })).toBe("Blocos");
    expect(targetLabel({ kind: "block", blockId: "x" })).toBe("Bloco");
    expect(targetLabel({ kind: "addBlock", index: 1 })).toBe("Novo bloco");
    expect(
      selectionMatches(
        { kind: "specs", variationId: "v" },
        { kind: "specs", variationId: "v", groupId: "g" },
      ),
    ).toBe(true);
    expect(
      selectionMatches({ kind: "files" }, { kind: "files", fileType: "LOGOS" }),
    ).toBe(true);
    expect(
      selectionMatches(
        { kind: "block", blockId: "a" },
        { kind: "block", blockId: "b" },
      ),
    ).toBe(false);
  });

  it("collapses nested navigation one level at a time", () => {
    expect(escapeTarget({ kind: "general", field: "title" })).toEqual({
      kind: "general",
    });
    expect(
      escapeTarget({ kind: "specs", groupId: "g", attributeId: "a" }),
    ).toEqual({ kind: "specs", groupId: "g", attributeId: undefined });
    expect(escapeTarget({ kind: "specs", groupId: "g" })).toEqual({
      kind: "specs",
      groupId: undefined,
    });
    expect(escapeTarget({ kind: "addBlock", index: 2 })).toEqual({
      kind: "blocks",
    });
    const stable = { kind: "files" } as const;
    expect(escapeTarget(stable)).toBe(stable);
  });
});
