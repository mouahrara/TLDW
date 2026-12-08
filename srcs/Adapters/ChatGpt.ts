import type { Adapter } from "./Adapter.ts";

export const chatGpt: Adapter = {
	id: "chatgpt",
	name: "ChatGPT",
	origin: "https://chatgpt.com",
	url: "https://chatgpt.com/?temporary-chat=true",
	fallbackUrl: "https://chatgpt.com/",
	composer: ['#prompt-textarea[contenteditable="true"]', 'div.ProseMirror[contenteditable="true"]', "form textarea"],
	sendButton: ['button[data-testid="send-button"]', "button[data-composer-submit]", 'form button[type="submit"]'],
	insertion: ["value", "paste", "type"],
	maxTokens: 20000,
	isSignInPage: (page: Location): boolean => page.pathname.startsWith("/auth/")
};
