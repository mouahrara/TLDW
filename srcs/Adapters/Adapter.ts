export interface Adapter
{
	id: string;
	name: string;
	origin: string;
	url: string;
	fallbackUrl?: string;
	composer: string[];
	sendButton: string[];
	insertion: InsertionMethod[];
	maxTokens: number;
	isSignInPage?: (location: Location) => boolean;
	enablePrivate?: () => Promise<void>;
}

export type InsertionMethod = "paste" | "type" | "value";

export function find<T extends Element>(selectors: string[]): T | null
{
	for (const selector of selectors)
	{
		const element: T | null = document.querySelector<T>(selector);

		if (element)
		{
			return element;
		}
	}
	return null;
}
