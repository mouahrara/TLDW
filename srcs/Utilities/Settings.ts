import { api } from "./Api.ts";

export interface Settings
{
	assistant: string;
	copyOnly: boolean;
	language: string;
	template: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
	assistant: "gemini",
	copyOnly: false,
	language: "",
	template: null
};

export async function readSettings(): Promise<Settings>
{
	const stored: Partial<Settings> = await api.storage.local.get<Partial<Settings>>(Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]);

	return { ...DEFAULT_SETTINGS, ...stored };
}

export async function writeSettings(settings: Partial<Settings>): Promise<void>
{
	await api.storage.local.set(settings);
}
