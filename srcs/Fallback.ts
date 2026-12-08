import { adapterById } from "./Adapters/Registry.ts";
import { translate, useLocale } from "./Utilities/I18n.ts";
import { readLocale } from "./Utilities/Locale.ts";
import { send, type Job } from "./Utilities/Messages.ts";
import { showNotice } from "./Utilities/Notice.ts";

async function initialize(): Promise<void>
{
	const tabId: number = Number(new URLSearchParams(location.search).get("tab"));
	const job: Job | null = await send<Job | null>({ type: "take", tabId });

	if (!job)
	{
		window.close();
		return;
	}
	useLocale(await readLocale());
	showNotice({ message: translate("errorService", adapterById(job.assistant)?.name ?? job.assistant), duration: 10000 });
}

void initialize();
