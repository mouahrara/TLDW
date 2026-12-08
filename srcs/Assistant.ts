import type { Adapter } from "./Adapters/Adapter.ts";
import { ADAPTERS } from "./Adapters/Registry.ts";
import { deliver, fail, type DeliveryContext } from "./Assistant/Delivery.ts";
import { syncLocale } from "./Utilities/Locale.ts";
import { send, type Job } from "./Utilities/Messages.ts";
import { sleep } from "./Utilities/Wait.ts";

/** The background may still be registering the job when the page loads, hence the retries. */
async function claim(): Promise<Job | null>
{
	for (let attempt: number = 0; attempt < 4; attempt++)
	{
		const job: Job | null = await send<Job | null>({ type: "claim" });

		if (job)
		{
			return job;
		}
		await sleep(500);
	}
	return null;
}

async function run(): Promise<void>
{
	const adapter: Adapter | undefined = ADAPTERS.find((candidate: Adapter): boolean => candidate.origin === location.origin);

	if (!adapter)
	{
		return;
	}

	const job: Job | null = await claim();

	if (job?.assistant !== adapter.id)
	{
		return;
	}

	const context: DeliveryContext = {
		adapter,
		job,
		release: async (): Promise<void> => { await send<null>({ type: "release" }); },
		keep: async (): Promise<void> => { await send<null>({ type: "fail" }); }
	};

	try
	{
		await syncLocale();
		await (job.failed ? fail(context) : deliver(context));
	}
	catch (error: unknown)
	{
		console.error("TLDW", error);
		await fail(context);
	}
}

run().catch((error: unknown): void => { console.error("TLDW", error); });
