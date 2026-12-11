import { describe, expect, it } from "vitest";
import { readJwtExp } from "./jwt-exp";

function tokenWith(payload: unknown) {
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

describe("readJwtExp", () => {
  it("reads a numeric expiration from an unsigned JWT payload", () => {
    expect(readJwtExp(tokenWith({ exp: 1_900_000_000 }))).toBe(1_900_000_000);
  });

  it("rejects malformed tokens and payloads without numeric exp", () => {
    expect(readJwtExp("not-a-token")).toBeNull();
    expect(readJwtExp(tokenWith({ exp: "1900000000" }))).toBeNull();
    expect(readJwtExp("header.%%% .signature")).toBeNull();
  });
});
