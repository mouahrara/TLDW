import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { revealAnswer, sentMessage } from "../srcs/Assistant/Scroll.ts";

const PROMPT: string = "Summarize.\n[0:00] The first words.\n[9:59] And these are the very last words of the whole transcript.";

describe("revealing the answer", (): void =>
{
	beforeEach((): void =>
	{
		vi.useFakeTimers();
		document.body.innerHTML = '<main style="overflow-y: auto"><div><p>Summarize. [0:00] The first words.</p><p id="end">[9:59] And these are the very last words of the whole transcript.</p></div><p>Answer</p></main>';
	});

	afterEach((): void =>
	{
		window.dispatchEvent(new Event("wheel"));
		vi.useRealTimers();
	});

	function conversation(): Mock
	{
		const main: HTMLElement = document.querySelector("main") as HTMLElement;
		const scrollBy: Mock = vi.fn();

		Object.defineProperties(main, { scrollHeight: { value: 5000 }, clientHeight: { value: 500 } });
		main.scrollBy = scrollBy;
		return scrollBy;
	}

	it("finds where the sent message ends", (): void =>
	{
		expect(sentMessage(PROMPT)?.closest("div")).not.toBeNull();
		expect(sentMessage("Something else entirely")).toBeNull();
	});

	it("scrolls to it until the user acts", (): void =>
	{
		const scrollBy: Mock = conversation();

		revealAnswer(PROMPT);
		vi.advanceTimersByTime(400);
		window.dispatchEvent(new Event("wheel"));
		vi.advanceTimersByTime(1000);
		expect(scrollBy).toHaveBeenCalledTimes(3);
	});
});
