import type { Adapter } from "./Adapter.ts";

export const claude: Adapter = {
	id: "claude",
	name: "Claude",
	origin: "https://claude.ai",
	url: "https://claude.ai/new?incognito=",
	composer: ['[data-testid="chat-input"]'],
	sendButton: ['button[data-testid="chat-input-send"]'],
	insertion: ["type", "paste"],
	maxTokens: 100000,
	isSignInPage: (page: Location): boolean => page.pathname.startsWith("/login")
};
