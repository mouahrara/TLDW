import { beforeEach, describe, expect, it } from "vitest";
import type { Adapter } from "../srcs/Adapters/Adapter.ts";
import { chatGpt } from "../srcs/Adapters/ChatGpt.ts";
import { insert, isComplete, submit } from "../srcs/Assistant/Composer.ts";

const adapter: Adapter = { ...chatGpt, insertion: ["value"] };

describe("composer", (): void =>
{
	beforeEach((): void =>
	{
		document.body.innerHTML = '<form><textarea></textarea><button type="submit"></button></form>';
	});

	it("ignores the layout, list markers and link labels added by editors", (): void =>
	{
		const ending: string = "and this is the end of a transcript that is long enough";

		expect(isComplete("- a\n* b\n1. c", "a b c")).toBe(true);
		expect(isComplete(`See https://example.com/a/very/long/address ${ending}`, `See Example ${ending}`)).toBe(true);
	});

	it("detects a missing end", (): void =>
	{
		expect(isComplete("abc", "ab")).toBe(false);
	});

	it("reports how much of a truncated text was accepted", async (): Promise<void> =>
	{
		const area: HTMLTextAreaElement | null = document.querySelector("textarea");

		area?.addEventListener("input", (): void => { area.value = area.value.slice(0, 5); });
		await expect(insert(adapter, "a long transcript")).resolves.toBe(5);
		expect(area?.value).toBe("");
	}, 10000);

	it("reports a successful submission only once the composer is empty", async (): Promise<void> =>
	{
		document.querySelector("form")?.addEventListener("submit", (event: Event): void =>
		{
			event.preventDefault();
			(event.target as HTMLFormElement).reset();
		});
		await insert(adapter, "text");
		await expect(submit(adapter)).resolves.toBe("sent");
	});
});
