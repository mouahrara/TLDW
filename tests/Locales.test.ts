import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Messages = Record<string, { message: string }>;

function read(locale: string): Messages
{
	return JSON.parse(readFileSync(`srcs/_locales/${locale}/messages.json`, "utf8")) as Messages;
}

function sources(directory: string): string
{
	return readdirSync(directory, { recursive: true, encoding: "utf8" })
		.filter((file: string): boolean => /\.(ts|html)$/.test(file))
		.map((file: string): string => readFileSync(`${directory}/${file}`, "utf8"))
		.join("\n");
}

describe("locales", (): void =>
{
	const english: Messages = read("en");

	it.each(readdirSync("srcs/_locales"))("%s has the same keys and a usable default prompt", (locale: string): void =>
	{
		const messages: Messages = read(locale);

		expect(Object.keys(messages).sort()).toEqual(Object.keys(english).sort());
		expect(messages["defaultPrompt"]?.message).toContain("{transcript}");
	});

	it("has no unused key", (): void =>
	{
		const code: string = sources("srcs") + sources("scripts");

		expect(Object.keys(english).filter((key: string): boolean => !code.includes(`"${key}"`) && !code.includes(`__MSG_${key}__`))).toEqual([]);
	});

	it("defines every key used by the code", (): void =>
	{
		const used: string[] = [...sources("srcs").matchAll(/(?:translate\(|data-i18n=|TranscriptError\()"(\w+)"|"(error[A-Z]\w+)"/g)]
			.map((match: RegExpMatchArray): string => match[1] ?? match[2] ?? "");

		expect(used.filter((key: string): boolean => !(key in english))).toEqual([]);
	});
});
