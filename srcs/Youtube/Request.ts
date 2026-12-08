import { translate } from "../Utilities/I18n.ts";
import { send, type SummarizeResult } from "../Utilities/Messages.ts";
import { closeNotice, copyAction, copyText, showNotice } from "../Utilities/Notice.ts";
import { fetchTranscript, type Transcript } from "./Transcript.ts";

let busy: boolean = false;

/** Browsers refuse the clipboard when the click is too old, in which case a Copy button is offered. */
async function copy(text: string): Promise<void>
{
	try
	{
		await copyText(text);
		showNotice({ message: translate("copied"), duration: 3000 });
	}
	catch
	{
		showNotice({ message: translate("copyReady"), action: copyAction(text), duration: 10000 });
	}
}

export async function requestSummary(videoId: string): Promise<void>
{
	if (busy)
	{
		return;
	}
	busy = true;
	showNotice({ message: translate("fetching") });
	try
	{
		const transcript: Transcript = await fetchTranscript(videoId);
		const result: SummarizeResult | null = await send<SummarizeResult | null>({ type: "summarize", video: transcript.video, transcript: transcript.text });

		if (!result)
		{
			throw new Error("The background could not prepare the summary");
		}
		if (result.copy === undefined)
		{
			closeNotice();
		}
		else
		{
			await copy(result.copy);
		}
	}
	catch (error: unknown)
	{
		console.error("TLDW", error);
		showNotice({ message: translate("errorTranscript"), duration: 10000 });
	}
	finally
	{
		busy = false;
	}
}
