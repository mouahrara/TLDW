import { api } from "./Api.ts";
import type { PromptValues, Video } from "./Prompt.ts";

export interface Job
{
	assistant: string;
	template: string;
	values: PromptValues;
	createdAt: number;
	claimed: boolean;
	failed?: boolean;
}

export type Message =
	| { type: "summarize"; video: Video; transcript: string }
	| { type: "claim" }
	| { type: "fail" }
	| { type: "locale" }
	| { type: "take"; tabId: number }
	| { type: "release" };

export interface SummarizeResult
{
	copy?: string;
}

export async function send<T>(message: Message): Promise<T>
{
	return await api.runtime.sendMessage<Message, T>(message);
}
