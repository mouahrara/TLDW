import { api } from "./Api.ts";

export interface Entry
{
	message: string;
	placeholders?: Record<string, { content: string }>;
}

export interface Locale
{
	language: string;
	catalog: Record<string, Entry> | null;
}

let locale: Locale | null = null;

/** Selects the translations to use; a null catalog leaves the choice to the browser. */
export function useLocale(next: Locale): void
{
	locale = next;
}

export function interfaceLanguage(): string
{
	return locale?.language ?? api.i18n.getUILanguage();
}

export function formatMessage(entry: Entry, substitutions: string[]): string
{
	return entry.message.replace(/\$(\w+)\$/g, (match: string, name: string): string =>
	{
		const content: string | undefined = entry.placeholders?.[name.toLowerCase()]?.content;

		return content ? substitutions[Number(content.slice(1)) - 1] ?? "" : match;
	});
}

export function translate(key: string, ...substitutions: string[]): string
{
	const entry: Entry | undefined = locale?.catalog?.[key];

	return entry ? formatMessage(entry, substitutions) : api.i18n.getMessage(key, substitutions) || key;
}

export function translatePage(root: ParentNode): void
{
	root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element: HTMLElement): void =>
	{
		element.textContent = translate(element.dataset["i18n"] ?? "");
	});
}
