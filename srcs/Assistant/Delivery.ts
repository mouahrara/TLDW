import { find, type Adapter } from "../Adapters/Adapter.ts";
import { translate } from "../Utilities/I18n.ts";
import type { Job } from "../Utilities/Messages.ts";
import { showNotice } from "../Utilities/Notice.ts";
import { buildPrompt, characterLimit, fitPrompt } from "../Utilities/Prompt.ts";
import { waitFor } from "../Utilities/Wait.ts";
import { insert, submit, type Submission } from "./Composer.ts";
import { revealAnswer } from "./Scroll.ts";

const FALLBACK_KEY: string = "tldw-fallback";
const ATTEMPTS: number = 6;

export interface DeliveryContext
{
	adapter: Adapter;
	job: Job;
	release: () => Promise<void>;
	keep: () => Promise<void>;
}

/** The job is kept while the message is shown: sites that reload the page would otherwise lose it. */
export async function fail(context: DeliveryContext): Promise<void>
{
	await context.keep();
	showNotice({ message: translate("errorService", context.adapter.name), duration: 10000, onClose: (): void => { void context.release(); } });
}

/** When the site truncates or refuses the prompt, the transcript is shortened further and tried again. */
export async function place(context: DeliveryContext): Promise<string | null>
{
	const { adapter, job }: DeliveryContext = context;
	let limit: number = characterLimit(buildPrompt(job.template, job.values), adapter.maxTokens);

	for (let attempt: number = 0; attempt < ATTEMPTS; attempt++)
	{
		const prompt: string = fitPrompt(job.template, job.values, limit);
		const accepted: number = await insert(adapter, prompt);

		if (accepted < prompt.length)
		{
			if (accepted === 0)
			{
				return null;
			}
			limit = Math.floor(accepted * 0.98);
			continue;
		}

		const submission: Submission = await submit(adapter);

		if (submission !== "refused")
		{
			return submission === "sent" ? prompt : null;
		}
		limit = Math.floor(prompt.length * 0.6);
	}
	return null;
}

export async function deliver(context: DeliveryContext): Promise<void>
{
	const { adapter }: DeliveryContext = context;
	const state: HTMLElement | "signedOut" | null = await waitFor((): HTMLElement | "signedOut" | null =>
		adapter.isSignInPage?.(location) ? "signedOut" : find<HTMLElement>(adapter.composer), 20000);

	if (state === "signedOut" && adapter.fallbackUrl && !sessionStorage.getItem(FALLBACK_KEY))
	{
		sessionStorage.setItem(FALLBACK_KEY, "1");
		location.assign(adapter.fallbackUrl);
		return;
	}
	sessionStorage.removeItem(FALLBACK_KEY);
	if (!state || state === "signedOut")
	{
		await fail(context);
		return;
	}
	await adapter.enablePrivate?.();
	const sent: string | null = await place(context);

	if (sent === null)
	{
		await fail(context);
		return;
	}
	revealAnswer(sent);
	await context.release();
}
