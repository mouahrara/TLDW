import { describe, expect, it, vi } from "vitest";
import { closeNotice, showNotice } from "../srcs/Utilities/Notice.ts";

vi.mock("../srcs/Utilities/I18n.ts", (): object => ({ interfaceLanguage: (): string => "en", translate: (key: string): string => key }));

function timer(): Element | null | undefined
{
	return document.getElementById("tldw-notice")?.shadowRoot?.querySelector(".timer");
}

describe("notice", (): void =>
{
	it("comes back if the page removes it, until it is closed", (): void =>
	{
		vi.useFakeTimers();
		showNotice({ message: "text" });
		document.getElementById("tldw-notice")?.remove();
		vi.advanceTimersByTime(600);
		expect(document.getElementById("tldw-notice")).not.toBeNull();
		expect(timer()).toBeNull();
		closeNotice();
		vi.advanceTimersByTime(600);
		expect(document.getElementById("tldw-notice")).toBeNull();
		vi.useRealTimers();
	});

	it("closes once its timer bar is full", (): void =>
	{
		const closed: () => void = vi.fn();

		showNotice({ message: "text", duration: 1000, onClose: closed });
		timer()?.dispatchEvent(new Event("animationend"));
		expect(document.getElementById("tldw-notice")).toBeNull();
		expect(closed).toHaveBeenCalledOnce();
	});
});
