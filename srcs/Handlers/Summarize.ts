import type { Adapter } from "../Adapters/Adapter.ts";
import { adapterById } from "../Adapters/Registry.ts";
import { api } from "../Utilities/Api.ts";
import { interfaceLanguage, translate, useLocale } from "../Utilities/I18n.ts";
import { readLocale } from "../Utilities/Locale.ts";
import type { SummarizeResult } from "../Utilities/Messages.ts";
import { buildPrompt, languageName, type PromptValues, type Video } from "../Utilities/Prompt.ts";
import { DEFAULT_SETTINGS, readSettings, type Settings } from "../Utilities/Settings.ts";
import { watchJob, writeJob } from "./Jobs.ts";

export async function summarize(video: Video, transcript: string, source: chrome.tabs.Tab | undefined): Promise<SummarizeResult>
{
	const settings: Settings = await readSettings();
	const adapter: Adapter | undefined = adapterById(settings.assistant) ?? adapterById(DEFAULT_SETTINGS.assistant);

	if (!adapter)
	{
		throw new Error("No AI service");
	}
	useLocale(await readLocale());

	const template: string = settings.template ?? translate("defaultPrompt");
	const values: PromptValues = {
		title: video.title,
		description: video.description,
		transcript,
		language: languageName(api.i18n.getUILanguage(), interfaceLanguage())
	};

	if (settings.copyOnly)
	{
		return { copy: buildPrompt(template, values) };
	}
	if (!await api.permissions.contains({ origins: [`${adapter.origin}/*`] }))
	{
		await api.runtime.openOptionsPage();
		return {};
	}

	const tab: chrome.tabs.Tab = await api.tabs.create(source ? { index: source.index + 1, windowId: source.windowId } : {});

	if (tab.id === undefined)
	{
		throw new Error("No tab");
	}
	await writeJob(tab.id, { assistant: adapter.id, template, values, createdAt: Date.now(), claimed: false });
	await watchJob(tab.id);
	await api.tabs.update(tab.id, { url: adapter.url });
	return {};
}
