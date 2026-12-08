/** Keeps the chosen translation if it exists, otherwise follows the browser, otherwise English. */
export function resolveLanguage(chosen: string, browser: string, available: string[]): string
{
	const regional: string = browser.replace("-", "_");
	const base: string = browser.split("-")[0] ?? browser;

	return [chosen, regional, base].find((code: string): boolean => available.includes(code)) ?? "en";
}
