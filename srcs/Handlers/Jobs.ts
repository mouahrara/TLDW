import { api } from "../Utilities/Api.ts";
import type { Job } from "../Utilities/Messages.ts";

export const LIFETIME: number = 10 * 60 * 1000;

function key(tabId: number): string
{
	return `job:${tabId}`;
}

export async function readJob(tabId: number): Promise<Job | null>
{
	const stored: Record<string, Job> = await api.storage.session.get<Record<string, Job>>(key(tabId));
	const job: Job | undefined = stored[key(tabId)];

	if (job && Date.now() - job.createdAt > LIFETIME)
	{
		await removeJob(tabId);
		return null;
	}
	return job ?? null;
}

export async function writeJob(tabId: number, job: Job): Promise<void>
{
	await api.storage.session.set({ [key(tabId)]: job });
}

export async function removeJob(tabId: number): Promise<void>
{
	await api.storage.session.remove(key(tabId));
}

export function tabIdFromAlarm(name: string): number | null
{
	const match: RegExpExecArray | null = /^job:(\d+)$/.exec(name);

	return match ? Number(match[1]) : null;
}

/** Fires if the assistant page never asked for its job, typically after a redirect to a sign-in site. */
export async function watchJob(tabId: number): Promise<void>
{
	await api.alarms.create(key(tabId), { delayInMinutes: 0.5 });
}
