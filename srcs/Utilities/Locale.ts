import { api } from "./Api.ts";
import { useLocale, type Entry, type Locale } from "./I18n.ts";
import { resolveLanguage } from "./Language.ts";
import { send } from "./Messages.ts";
import { readSettings } from "./Settings.ts";

declare const LOCALES: string[];

export async function currentLanguage(): Promise<string>
{
	return resolveLanguage((await readSettings()).language, api.i18n.getUILanguage(), LOCALES);
}

/** For the background and the extension pages, which can read the translation files. */
export async function readLocale(): Promise<Locale>
{
	const folder: string = await currentLanguage();
	const response: Response = await fetch(api.runtime.getURL(`_locales/${folder}/messages.json`));

	return { language: folder.replace("_", "-"), catalog: await response.json() as Record<string, Entry> };
}

/** For content scripts, which get the translations from the background. */
export async function syncLocale(): Promise<void>
{
	const locale: Locale | null = await send<Locale | null>({ type: "locale" });

	if (locale)
	{
		useLocale(locale);
	}
}
