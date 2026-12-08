import { describe, expect, it } from "vitest";
import { buildPrompt, characterLimit, estimateTokens, fitPrompt, languageName, trimTranscript } from "../srcs/Utilities/Prompt.ts";

describe("buildPrompt", (): void =>
{
	it("fills the placeholders without expanding those found in the values", (): void =>
	{
		expect(buildPrompt("{title} {transcript}", { language: "", title: "{transcript}", description: "", transcript: "$& {title}" })).toBe("{transcript} $& {title}");
	});

	it("names languages in the interface language", (): void =>
	{
		expect(languageName("fr", "en")).toBe("French");
		expect(languageName("en-US", "fr")).toBe("anglais");
	});
});

describe("trimTranscript", (): void =>
{
	const lines: string[] = Array.from({ length: 200 }, (_value: unknown, index: number): string => `[${index}] ${"word ".repeat(40)}`.trim());
	const transcript: string = lines.join("\n");

	it("fills the budget, keeping both ends and pieces spread over the middle", (): void =>
	{
		const result: string = trimTranscript(transcript, 10000);
		const kept: number[] = [...result.matchAll(/\[(\d+)\]/g)].map((match: RegExpMatchArray): number => Number(match[1]));

		expect(result.length).toBeLessThanOrEqual(10000);
		expect(result.length).toBeGreaterThan(9000);
		expect(kept.slice(0, 10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
		expect(kept.at(-1)).toBe(199);
		for (const start of [40, 80, 120])
		{
			expect(kept.some((index: number): boolean => index >= start && index < start + 40)).toBe(true);
		}
	});

	it("stays within any budget without losing either end", (): void =>
	{
		const huge: string = Array.from({ length: 3000 }, (_value: unknown, index: number): string => `[${index}] ${"x".repeat(1 + index * 37 % 900)}`).join("\n");

		for (let budget: number = 5000; budget < huge.length; budget += 24989)
		{
			const result: string = trimTranscript(huge, budget);

			expect(result.length).toBeLessThanOrEqual(budget);
			expect(result.startsWith("[0] ")).toBe(true);
			expect(result.endsWith(huge.slice(huge.lastIndexOf("\n") + 1))).toBe(true);
		}
	});

	it("allows fewer characters for dense scripts", (): void =>
	{
		expect(estimateTokens("abcd".repeat(100))).toBe(100);
		expect(characterLimit("abcd".repeat(100), 50)).toBe(200);
		expect(characterLimit("日本語".repeat(100), 50)).toBe(50);
	});

	it("shortens only the transcript of a prompt", (): void =>
	{
		const prompt: string = fitPrompt("Title {title}\n{transcript}", { title: "T", description: "", language: "", transcript }, 5000);

		expect(prompt.length).toBeLessThanOrEqual(5000);
		expect(prompt.startsWith("Title T\n[0]")).toBe(true);
	});
});
