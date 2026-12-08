import { execFileSync } from "node:child_process";
import { createHash, createPublicKey } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { GECKO_ID, REPOSITORY, version } from "./Project.ts";

const OUT: string = "web-ext-artifacts/release";
const SIGNED: string = "dist/signed";
const SOURCES: string = "dist/sources.zip";
const KEY: string = "key.pem";
const CRX: string = "dist/chromium.crx";
const CHROMIUM: string = process.env["CHROMIUM_PATH"] ?? "chromium";

function run(command: string, args: string[]): void
{
	execFileSync(command, args, { stdio: "inherit" });
}

/** Chromium identifies an extension by the hash of its public key, written with the letters a to p. */
async function chromiumId(): Promise<string>
{
	const publicKey: Buffer = createPublicKey(await readFile(KEY)).export({ type: "spki", format: "der" });
	const hash: string = createHash("sha256").update(publicKey).digest("hex").slice(0, 32);

	return hash.replace(/./g, (digit: string): string => String.fromCharCode("a".charCodeAt(0) + parseInt(digit, 16)));
}

if (!process.env["WEB_EXT_API_KEY"] || !process.env["WEB_EXT_API_SECRET"])
{
	throw new Error("Missing addons.mozilla.org API keys. The environment variables WEB_EXT_API_KEY and WEB_EXT_API_SECRET must be set.");
}
if (!existsSync(KEY))
{
	throw new Error(`Missing Chromium signing key. The file ${KEY} must be present at the root of the project.`);
}
if (execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }) !== "")
{
	throw new Error("Uncommitted changes detected. All changes must be committed before a release.");
}

const current: string = await version();
const xpi: string = `tldw-${current}.xpi`;
const zip: string = `tldw-${current}.zip`;
const crx: string = `tldw-${current}.crx`;
const download: string = `${REPOSITORY}/releases/download/${current}`;
const updates: string = `${REPOSITORY}/releases/latest/download/updates.xml`;

run("npm", ["run", "package"]);
await rm(CRX, { force: true });
run(CHROMIUM, [`--user-data-dir=${tmpdir()}/tldw-pack`, `--pack-extension=${resolve("dist/chromium")}`, `--pack-extension-key=${resolve(KEY)}`, "--no-message-box"]);
if (!existsSync(CRX))
{
	throw new Error(`No packed file found at ${CRX}. Chromium failed to pack the extension.`);
}
run("git", ["archive", "--format=zip", `--output=${SOURCES}`, "HEAD"]);
await rm(SIGNED, { recursive: true, force: true });
run("npx", ["web-ext", "sign", "--channel", "unlisted", "--source-dir", "dist/firefox", "--artifacts-dir", SIGNED, "--upload-source-code", SOURCES]);

const signed: string | undefined = (await readdir(SIGNED)).find((file: string): boolean => file.endsWith(".xpi"));

if (signed === undefined)
{
	throw new Error(`No signed file found in ${SIGNED}. If the submission is still under review, the file will be available on addons.mozilla.org.`);
}
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await copyFile(`${SIGNED}/${signed}`, `${OUT}/${xpi}`);
await copyFile(`web-ext-artifacts/tldw-${current}-chromium.zip`, `${OUT}/${zip}`);
await writeFile(`${OUT}/updates.json`, `${JSON.stringify({ addons: { [GECKO_ID]: { updates: [{ version: current, update_link: `${download}/${xpi}` }] } } }, null, "\t")}\n`);
await copyFile(CRX, `${OUT}/${crx}`);
const id: string = await chromiumId();

await writeFile(`${OUT}/updates.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<gupdate xmlns="http://www.google.com/update2/response" protocol="2.0">
	<app appid="${id}">
		<updatecheck codebase="${download}/${crx}" version="${current}" />
	</app>
</gupdate>
`);
await writeFile(`${OUT}/${id}.json`, `${JSON.stringify({ external_update_url: updates }, null, "\t")}\n`);
console.log(`\nCreate the GitHub release "${current}" (tag: ${current}) with all the files of ${OUT}.`);
