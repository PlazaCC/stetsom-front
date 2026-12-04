import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getRequestConfig: (
    createConfig: (context: {
      requestLocale: Promise<string | undefined>;
    }) => unknown,
  ) => createConfig,
}));

import requestConfig from "./request";

describe("next-intl request configuration", () => {
  it("loads the requested message catalog when the locale is supported", async () => {
    const config = await requestConfig({
      requestLocale: Promise.resolve("en"),
    });

    expect(config.locale).toBe("en");
    expect(config.messages).toHaveProperty("Nav");
  });

  it("falls back to the configured default for unsupported or missing locales", async () => {
    const unsupported = await requestConfig({
      requestLocale: Promise.resolve("fr"),
    });
    const missing = await requestConfig({
      requestLocale: Promise.resolve(undefined),
    });

    expect(unsupported.locale).toBe("pt-BR");
    expect(unsupported.messages).toHaveProperty("Nav");
    expect(missing.locale).toBe("pt-BR");
  });
});
