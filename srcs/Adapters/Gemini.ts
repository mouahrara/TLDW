import { waitFor } from "../Utilities/Wait.ts";
import type { Adapter } from "./Adapter.ts";

const TOGGLE: string = "temp-chat-button button";
const ACTIVE: string = "chat-window.is-temporary-chat";
const SIGNED_OUT: string = '[data-test-id="sign-in-button"], [data-testid="sign-in-button"], a[href*="ServiceLogin"]';

/** Gemini has no address for temporary chats, and offers no button at all to signed-out visitors. */
async function enablePrivate(): Promise<void>
{
	const found: Element | null = await waitFor((): Element | null => document.querySelector(TOGGLE) ?? document.querySelector(SIGNED_OUT), 3000);

	if (found?.matches(TOGGLE) && !document.querySelector(ACTIVE))
	{
		(found as HTMLElement).click();
		await waitFor((): Element | null => document.querySelector(ACTIVE), 3000);
	}
}

export const gemini: Adapter = {
	id: "gemini",
	name: "Gemini",
	origin: "https://gemini.google.com",
	url: "https://gemini.google.com/app",
	composer: ['.ql-editor[contenteditable="true"]'],
	sendButton: ['button:has(mat-icon[fonticon="arrow_upward"])', "button.send-button", 'button:has(mat-icon[fonticon="send"])'],
	insertion: ["type", "paste"],
	maxTokens: 24000,
	enablePrivate
};
