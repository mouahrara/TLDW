import { describe, expect, it } from "vitest";
import { formatMessage } from "../srcs/Utilities/I18n.ts";

describe("formatMessage", (): void =>
{
	it("fills named placeholders", (): void =>
	{
		expect(formatMessage({ message: "$NAME$ and $NAME$", placeholders: { name: { content: "$1" } } }, ["Gemini"])).toBe("Gemini and Gemini");
	});
});
