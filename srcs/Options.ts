import type { Adapter } from "./Adapters/Adapter.ts";
import { ADAPTERS } from "./Adapters/Registry.ts";
import { api } from "./Utilities/Api.ts";
import { createDropdown, type Choice } from "./Utilities/Dropdown.ts";
import { interfaceLanguage, translate, translatePage, useLocale } from "./Utilities/I18n.ts";
import { currentLanguage, readLocale } from "./Utilities/Locale.ts";
import { readSettings, writeSettings, type Settings } from "./Utilities/Settings.ts";

declare const LOCALES: string[];

function element<T extends HTMLElement>(id: string): T
{
	return document.getElementById(id) as T;
}

function origins(): string[]
{
	return ["https://www.youtube.com/*", ...ADAPTERS.map((adapter: Adapter): string => `${adapter.origin}/*`)];
}

async function refreshPermissions(): Promise<void>
{
	element("permissions").hidden = await api.permissions.contains({ origins: origins() });
}

function showTemplateError(visible: boolean): void
{
	element("templateError").hidden = !visible;
	element("template").setAttribute("aria-invalid", String(visible));
}

function refreshReset(value: string): void
{
	element<HTMLButtonElement>("reset").disabled = value === translate("defaultPrompt");
}

/** A prompt without the transcript is not saved. */
async function saveTemplate(value: string): Promise<void>
{
	const valid: boolean = value.includes("{transcript}");

	showTemplateError(!valid);
	refreshReset(value);
	if (valid)
	{
		await writeSettings({ template: value === translate("defaultPrompt") ? null : value });
	}
}

/** Each language is named in itself. */
function languageChoice(folder: string): Choice
{
	const code: string = folder.replace("_", "-");
	const name: string = new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;

	return { value: folder, label: name.charAt(0).toLocaleUpperCase(code) + name.slice(1) };
}

function assistantChoice(adapter: Adapter, selected: string): HTMLLabelElement
{
	const label: HTMLLabelElement = document.createElement("label");
	const input: HTMLInputElement = document.createElement("input");

	input.type = "radio";
	input.name = "assistant";
	input.value = adapter.id;
	input.checked = adapter.id === selected;
	input.addEventListener("change", (): void => { void writeSettings({ assistant: adapter.id }); });
	label.append(input, adapter.name);
	return label;
}

async function initialize(): Promise<void>
{
	const settings: Settings = await readSettings();
	const copyOnly: HTMLInputElement = element<HTMLInputElement>("copyOnly");
	const template: HTMLTextAreaElement = element<HTMLTextAreaElement>("template");
	const dim: () => void = (): void => { element("destination").classList.toggle("disabled", copyOnly.checked); };

	useLocale(await readLocale());
	translatePage(document);
	document.documentElement.lang = interfaceLanguage();
	element("assistants").append(...ADAPTERS.map((adapter: Adapter): HTMLLabelElement => assistantChoice(adapter, settings.assistant)));
	copyOnly.checked = settings.copyOnly;
	template.value = settings.template ?? translate("defaultPrompt");
	dim();
	refreshReset(template.value);
	createDropdown(element("language"), LOCALES.map(languageChoice), await currentLanguage(), (language: string): void =>
	{
		void writeSettings({ language }).then((): void => { location.reload(); });
	});
	element("language").querySelector("button")?.setAttribute("aria-describedby", "languageLabel");

	copyOnly.addEventListener("change", (): void => { dim(); void writeSettings({ copyOnly: copyOnly.checked }); });
	template.addEventListener("input", (): void => { void saveTemplate(template.value); });
	element("reset").addEventListener("click", (): void =>
	{
		template.value = translate("defaultPrompt");
		showTemplateError(false);
		refreshReset(template.value);
		void writeSettings({ template: null });
	});
	element("grant").addEventListener("click", (): void =>
	{
		void api.permissions.request({ origins: origins() }).then(refreshPermissions);
	});
	await refreshPermissions();
}

void initialize();
