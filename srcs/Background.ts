import { adapterById } from "./Adapters/Registry.ts";
import { readJob, removeJob, tabIdFromAlarm, writeJob } from "./Handlers/Jobs.ts";
import { summarize } from "./Handlers/Summarize.ts";
import { api } from "./Utilities/Api.ts";
import { currentLanguage, readLocale } from "./Utilities/Locale.ts";
import type { Job, Message } from "./Utilities/Messages.ts";
import { writeSettings } from "./Utilities/Settings.ts";

/** A job is only handed to the tab opened for it, and only while that tab shows the expected site. */
async function claim(sender: chrome.runtime.MessageSender): Promise<Job | null>
{
	const tabId: number | undefined = sender.tab?.id;
	const job: Job | null = tabId === undefined ? null : await readJob(tabId);

	if (tabId === undefined || !job || !sender.url?.startsWith(`${adapterById(job.assistant)?.origin ?? ""}/`))
	{
		return null;
	}
	await writeJob(tabId, { ...job, claimed: true });
	return job;
}

async function markFailed(sender: chrome.runtime.MessageSender): Promise<void>
{
	const job: Job | null = await claim(sender);

	if (job && sender.tab?.id !== undefined)
	{
		await writeJob(sender.tab.id, { ...job, claimed: true, failed: true });
	}
}

/** The address of a tab is only visible on permitted sites, so a missing one also means the tab went elsewhere. */
async function checkDelivery(tabId: number): Promise<void>
{
	const job: Job | null = await readJob(tabId);

	if (!job)
	{
		return;
	}

	const tab: chrome.tabs.Tab = await api.tabs.get(tabId);

	if (!job.claimed || !tab.url?.startsWith(`${adapterById(job.assistant)?.origin ?? ""}/`))
	{
		await api.tabs.create({ url: api.runtime.getURL(`pages/Fallback.html?tab=${tabId}`) });
	}
}

async function handle(message: Message, sender: chrome.runtime.MessageSender): Promise<unknown>
{
	switch (message.type)
	{
		case "summarize":
			return await summarize(message.video, message.transcript, sender.tab);
		case "claim":
			return await claim(sender);
		case "fail":
			await markFailed(sender);
			return null;
		case "locale":
			return await readLocale();
		case "release":
			if (sender.tab?.id !== undefined)
			{
				await removeJob(sender.tab.id);
			}
			return null;
		case "take":
		{
			if (!sender.url?.startsWith(api.runtime.getURL("")))
			{
				return null;
			}

			const job: Job | null = await readJob(message.tabId);

			await removeJob(message.tabId);
			return job;
		}
	}
}

api.runtime.onMessage.addListener((message: Message, sender: chrome.runtime.MessageSender, respond: (response: unknown) => void): boolean =>
{
	handle(message, sender).then(respond, (error: unknown): void =>
	{
		console.error("TLDW", error);
		respond(null);
	});
	return true;
});

api.alarms.onAlarm.addListener((alarm: chrome.alarms.Alarm): void =>
{
	const tabId: number | null = tabIdFromAlarm(alarm.name);

	if (tabId === null)
	{
		return;
	}
	void checkDelivery(tabId);
});

api.tabs.onRemoved.addListener((tabId: number): void =>
{
	void removeJob(tabId);
});

api.runtime.onInstalled.addListener((): void =>
{
	void currentLanguage().then(async (language: string): Promise<void> => { await writeSettings({ language }); });
});

api.action.onClicked.addListener((): void =>
{
	void api.runtime.openOptionsPage();
});
