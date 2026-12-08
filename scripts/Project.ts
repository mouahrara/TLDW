import { readFile } from "node:fs/promises";

export const GECKO_ID: string = "TLDW@mouahrara";
export const REPOSITORY: string = "https://github.com/mouahrara/TLDW";

export async function version(): Promise<string>
{
	return (JSON.parse(await readFile("package.json", "utf8")) as { version: string }).version;
}
