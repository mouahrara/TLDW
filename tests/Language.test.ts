import { describe, expect, it } from "vitest";
import { resolveLanguage } from "../srcs/Utilities/Language.ts";

describe("resolveLanguage", (): void =>
{
	it("keeps the choice, else follows the browser, else uses English", (): void =>
	{
		expect(resolveLanguage("en", "fr-FR", ["en", "fr"])).toBe("en");
		expect(resolveLanguage("", "fr-FR", ["en", "fr"])).toBe("fr");
		expect(resolveLanguage("auto", "de", ["en", "fr"])).toBe("en");
	});
});
