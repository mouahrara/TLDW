import { find, type Adapter, type InsertionMethod } from "../Adapters/Adapter.ts";
import { sleep, waitFor } from "../Utilities/Wait.ts";

export function composerText(composer: HTMLElement): string
{
	return composer instanceof HTMLTextAreaElement ? composer.value : composer.innerText;
}

/** Blanks out the numbers of ordered lists, keeping every other character at its position. */
function withoutNumbering(text: string): string
{
	return text.replace(/^[ \t]*\d+[.)][ \t]/gm, (marker: string): string => " ".repeat(marker.length));
}

/** Editors turn lines into lists and drop their markers, so only letters and digits are compared. */
export function significant(text: string): string
{
	return withoutNumbering(text).replace(/[^\p{L}\p{N}]/gu, "");
}

/** Editors also turn links into labels. Truncation cuts the end, so the end of the text must have arrived. */
export function isComplete(text: string, kept: string): boolean
{
	const received: string = significant(kept);
	const parts: string[] = text.split(/https?:\/\/\S+/).map(significant);
	const expected: string = parts.join("");
	const ending: string = (parts.findLast((part: string): boolean => part.length >= 40) ?? expected).slice(-80);

	return received.includes(ending) && received.length >= expected.length * 0.9;
}

function selectContent(composer: HTMLElement): void
{
	composer.focus();
	if (composer instanceof HTMLTextAreaElement)
	{
		composer.select();
		return;
	}
	getSelection()?.selectAllChildren(composer);
}

/** None of these methods reads or writes the system clipboard: the paste event is synthetic. */
function apply(composer: HTMLElement, text: string, method: InsertionMethod): void
{
	selectContent(composer);
	if (method === "value")
	{
		if (composer instanceof HTMLTextAreaElement)
		{
			Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(composer, text);
			composer.dispatchEvent(new Event("input", { bubbles: true }));
		}
		return;
	}
	if (method === "paste")
	{
		const data: DataTransfer = new DataTransfer();

		data.setData("text/plain", text);
		composer.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
		return;
	}
	document.execCommand("insertText", false, text);
}

export function clearComposer(composer: HTMLElement): void
{
	selectContent(composer);
	if (composer instanceof HTMLTextAreaElement)
	{
		apply(composer, "", "value");
		return;
	}
	document.execCommand("delete");
}

/** Number of characters of the original text that are covered by what the editor kept. */
export function acceptedLength(text: string, kept: string): number
{
	let remaining: number = significant(kept).length;
	let index: number = 0;

	for (const character of withoutNumbering(text))
	{
		if (remaining <= 0)
		{
			break;
		}
		remaining -= significant(character).length;
		index += character.length;
	}
	return index;
}

/** Waits until the editor holds the whole text, or stops changing: it kept part of it, or ignored the method. */
async function settle(composer: HTMLElement, text: string): Promise<void>
{
	let previous: string = "";
	let since: number = Date.now();

	await waitFor((): boolean =>
	{
		const current: string = composerText(composer);

		if (current !== previous)
		{
			previous = current;
			since = Date.now();
		}
		return isComplete(text, current) || Date.now() - since >= 300;
	}, 3000);
}

/** Returns the length of the text on success; otherwise how much the editor accepted, leaving it empty. */
export async function insert(adapter: Adapter, text: string): Promise<number>
{
	let accepted: number = 0;

	for (const method of adapter.insertion)
	{
		const composer: HTMLElement | null = find<HTMLElement>(adapter.composer);

		if (!composer)
		{
			break;
		}
		if (method === "value" && !(composer instanceof HTMLTextAreaElement))
		{
			continue;
		}
		apply(composer, text, method);
		await settle(composer, text);
		await sleep(50);
		if (isComplete(text, composerText(composer)))
		{
			return text.length;
		}
		accepted = Math.max(accepted, acceptedLength(text, composerText(composer)));
		if (composerText(composer).trim() !== "")
		{
			clearComposer(composer);
		}
	}
	return accepted;
}

export type Submission = "sent" | "refused" | "noButton";

/** "refused" means the send button stayed disabled, or the text is still there after clicking it. */
export async function submit(adapter: Adapter): Promise<Submission>
{
	const button: HTMLButtonElement | null = await waitFor((): HTMLButtonElement | null =>
	{
		const candidate: HTMLButtonElement | null = find<HTMLButtonElement>(adapter.sendButton);

		return candidate && !candidate.disabled && candidate.getAttribute("aria-disabled") !== "true" ? candidate : null;
	}, 10000);

	if (!button)
	{
		return find<HTMLButtonElement>(adapter.sendButton) ? "refused" : "noButton";
	}
	button.click();

	const emptied: boolean | null = await waitFor((): boolean =>
	{
		const composer: HTMLElement | null = find<HTMLElement>(adapter.composer);

		return !composer || composerText(composer).trim() === "";
	}, 10000);

	return emptied ? "sent" : "refused";
}
