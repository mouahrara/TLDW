import { execFileSync } from "node:child_process";
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import type { Adapter } from "../srcs/Adapters/Adapter.ts";
import { ADAPTERS } from "../srcs/Adapters/Registry.ts";
import { GECKO_ID, REPOSITORY, version } from "./Project.ts";

type Target = "chromium" | "firefox";

const ENTRIES: string[] = ["Background", "Youtube", "Assistant", "Options", "Fallback"];
const ICONS: Record<string, string> = Object.fromEntries([16, 32, 48, 96, 128].map((size: number): [string, string] => [String(size), `icons/icon-${size}.png`]));

/** Sites are derived from the adapter registry, so that adding an AI never requires editing the manifest. */
async function manifest(target: Target): Promise<object>
{
	const assistants: string[] = ADAPTERS.map((adapter: Adapter): string => `${adapter.origin}/*`);
	const youtube: string = "https://www.youtube.com/*";

	return {
		manifest_version: 3,
		name: "__MSG_extensionName__",
		description: "__MSG_extensionDescription__",
		version: await version(),
		author: "mouahrara",
		default_locale: "en",
		icons: ICONS,
		action: { default_icon: ICONS, default_title: "__MSG_settings__" },
		options_ui: { page: "pages/Options.html", open_in_tab: true },
		permissions: ["storage", "alarms"],
		host_permissions: [youtube, ...assistants],
		content_scripts: [
			{ matches: [youtube], js: ["Youtube.js"] },
			{ matches: assistants, js: ["Assistant.js"], run_at: "document_end" }
		],
		...target === "firefox"
			? {
				background: { scripts: ["Background.js"] },
				browser_specific_settings: {
					gecko: {
						id: GECKO_ID,
						strict_min_version: "140.0",
						update_url: `${REPOSITORY}/releases/latest/download/updates.json`,
						data_collection_permissions: { required: ["websiteContent"] }
					},
					gecko_android: { strict_min_version: "142.0" }
				}
			}
			: {
				background: { service_worker: "Background.js" },
				minimum_chrome_version: "120",
				update_url: `${REPOSITORY}/releases/latest/download/updates.xml`
			}
	};
}

for (const target of ["firefox", "chromium"] as Target[])
{
	const out: string = `dist/${target}`;

	await rm(out, { recursive: true, force: true });
	await mkdir(out, { recursive: true });
	await build({
		entryPoints: ENTRIES.map((entry: string): string => `srcs/${entry}.ts`),
		outdir: out,
		bundle: true,
		format: "iife",
		target: ["chrome120", "firefox140"],
		charset: "utf8",
		define: { LOCALES: JSON.stringify(await readdir("srcs/_locales")) },
		logLevel: "warning"
	});
	await cp("srcs/_locales", `${out}/_locales`, { recursive: true });
	await cp("srcs/Pages", `${out}/pages`, { recursive: true });
	await cp("srcs/icons", `${out}/icons`, { recursive: true, filter: (path: string): boolean => !path.endsWith(".svg") });
	await cp("LICENSE", `${out}/LICENSE`);
	await writeFile(`${out}/manifest.json`, `${JSON.stringify(await manifest(target), null, "\t")}\n`);
	if (process.argv.includes("--zip"))
	{
		execFileSync("npx", ["web-ext", "build", "--source-dir", out, "--artifacts-dir", "web-ext-artifacts", "--filename", `TLDW-${await version()}-${target}.zip`, "--overwrite-dest"], { stdio: "inherit" });
	}
}
