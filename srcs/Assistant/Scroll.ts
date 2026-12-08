import { significant } from "./Composer.ts";

const INTERVAL: number = 200;
const TIMEOUT: number = 15000;
const PATIENCE: number = 5000;
const INTERRUPTIONS: string[] = ["wheel", "touchstart", "mousedown", "keydown"];

function scrolls(element: Element): boolean
{
	return element.scrollHeight > element.clientHeight + 1 && (element === document.scrollingElement || /auto|scroll/.test(getComputedStyle(element).overflowY));
}

/** The deepest element showing the end of the prompt, that is the bottom of the message that was just sent. */
export function sentMessage(prompt: string): Element | null
{
	const ending: string = significant(prompt).slice(-60);
	const holds: (element: Element) => boolean = (element: Element): boolean => significant(element.textContent).includes(ending);
	let found: Element = document.body;

	if (ending === "" || !holds(found))
	{
		return null;
	}
	for (let child: Element | undefined = found; child; child = [...found.children].find(holds))
	{
		found = child;
	}
	return found;
}

/** How far to scroll to bring the end of the message near the top, ignoring what a collapsed message hides. */
function distance(message: Element, area: Element): number
{
	let bottom: number = message.getBoundingClientRect().bottom;

	for (let element: Element | null = message; element && element !== area; element = element.parentElement)
	{
		if (/hidden|clip/.test(getComputedStyle(element).overflowY))
		{
			bottom = Math.min(bottom, element.getBoundingClientRect().bottom);
		}
	}

	const top: number = area === document.scrollingElement ? 0 : area.getBoundingClientRect().top;

	return bottom - top - area.clientHeight * 0.3;
}

/** The conversation is the wide scrollable area, whatever the site: narrow ones are sidebars. */
function jumpToBottom(): void
{
	[...document.querySelectorAll("*")]
		.filter((element: Element): boolean => element.clientWidth >= window.innerWidth / 2 && scrolls(element))
		.forEach((element: Element): void => { element.scrollTo({ top: element.scrollHeight, behavior: "instant" }); });
}

/**
 * Brings the start of the answer into view. The target is the end of the prompt rather than the bottom of
 * the page, which would leave the reader at the end of a long answer. Any action of the user cancels it.
 */
export function revealAnswer(prompt: string): void
{
	const start: number = Date.now();
	let seen: boolean = false;
	const stop: () => void = (): void =>
	{
		clearInterval(interval);
		INTERRUPTIONS.forEach((type: string): void => { window.removeEventListener(type, stop, true); });
	};
	const reveal: () => void = (): void =>
	{
		const message: Element | null = sentMessage(prompt);
		let area: Element | null = message;

		while (area && !scrolls(area))
		{
			area = area.parentElement;
		}
		if (message && area)
		{
			seen = true;
			area.scrollBy({ top: distance(message, area), behavior: "instant" });
		}
		else if (!seen && Date.now() - start >= PATIENCE)
		{
			jumpToBottom();
			stop();
			return;
		}
		if (Date.now() - start >= TIMEOUT)
		{
			stop();
		}
	};
	const interval: ReturnType<typeof setInterval> = setInterval(reveal, INTERVAL);

	INTERRUPTIONS.forEach((type: string): void => { window.addEventListener(type, stop, true); });
	reveal();
}
