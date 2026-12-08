import type { Adapter } from "./Adapter.ts";
import { chatGpt } from "./ChatGpt.ts";
import { claude } from "./Claude.ts";
import { gemini } from "./Gemini.ts";

export const ADAPTERS: Adapter[] = [gemini, chatGpt, claude];

export function adapterById(id: string): Adapter | undefined
{
	return ADAPTERS.find((adapter: Adapter): boolean => adapter.id === id);
}
