import { translate } from "../Utilities/I18n.ts";
import { requestSummary } from "./Request.ts";
import { hasTranscript, videoIdFrom } from "./Transcript.ts";

const STYLE: string = `
button { cursor: pointer; border: 0; border-radius: 999px; padding: 0 14px; height: 36px; font: 600 13px/36px Roboto, system-ui, sans-serif; letter-spacing: 0.02em; }
.thumbnail button { height: 26px; line-height: 26px; padding: 0 10px; font-size: 11px; background: rgba(0, 0, 0, 0.8); color: #fff; }
.watch button { margin-right: 8px; height: 40px; line-height: 40px; padding: 0 16px; border-radius: 20px; font-size: 14px; font-weight: 500; background: rgba(128, 128, 128, 0.2); }
button[aria-disabled="true"] { cursor: default; opacity: 0.4; }
.floating button { background: #1f1f1f; color: #fff; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4); }
`;

interface ButtonHost
{
	host: HTMLElement;
	wrapper: HTMLElement;
	button: HTMLButtonElement;
}

const buttons: HTMLButtonElement[] = [];

function label(button: HTMLButtonElement): void
{
	const text: string = translate(button.getAttribute("aria-disabled") === "true" ? "noTranscript" : "buttonTitle");

	button.title = text;
	button.setAttribute("aria-label", text);
}

export function labelButtons(): void
{
	buttons.forEach(label);
}

/** Greys the button out once YouTube confirms that the video it points to has no transcript. */
async function check(button: HTMLButtonElement, videoId: string, current: () => string | null): Promise<void>
{
	button.setAttribute("aria-disabled", "false");
	label(button);

	const available: boolean = await hasTranscript(videoId);

	if (current() === videoId)
	{
		button.setAttribute("aria-disabled", String(!available));
		label(button);
	}
}

/** Copies the look of the neighbouring button, which follows YouTube's theme. */
function matchStyle(button: HTMLElement, model: Element): void
{
	const style: CSSStyleDeclaration = getComputedStyle(model);

	for (const property of ["color", "background-color", "height", "line-height", "font-family", "font-size", "font-weight"])
	{
		button.style.setProperty(property, property === "line-height" ? style.height : style.getPropertyValue(property));
	}
}

function createHost(id: string, videoId: () => string | null): ButtonHost
{
	const host: HTMLElement = document.createElement("div");
	const shadow: ShadowRoot = host.attachShadow({ mode: "open" });
	const style: HTMLStyleElement = document.createElement("style");
	const wrapper: HTMLDivElement = document.createElement("div");
	const button: HTMLButtonElement = document.createElement("button");

	host.id = id;
	style.textContent = STYLE;
	button.type = "button";
	button.textContent = "TLDW";
	buttons.push(button);
	button.addEventListener("click", (event: MouseEvent): void =>
	{
		const id: string | null = videoId();

		event.preventDefault();
		event.stopPropagation();
		if (id && button.getAttribute("aria-disabled") !== "true")
		{
			void requestSummary(id);
		}
	});
	wrapper.append(button);
	shadow.append(style, wrapper);
	return { host, wrapper, button };
}

/** A thumbnail is a large enough link to a video that contains a picture or the hover preview. */
export function thumbnailLink(target: Element): HTMLAnchorElement | null
{
	const link: HTMLAnchorElement | null = target.closest<HTMLAnchorElement>("a[href]");

	if (!link || !videoIdFrom(link.href) || !(link.querySelector("img, video, yt-image") || link.closest("ytd-video-preview")))
	{
		return null;
	}

	const box: DOMRect = link.getBoundingClientRect();

	return box.width >= 100 && box.height >= 50 ? link : null;
}

function contains(area: DOMRect, x: number, y: number): boolean
{
	return x >= area.left && x <= area.right && y >= area.top && y <= area.bottom;
}

/** A single button follows the hovered thumbnail, so that YouTube's own markup is never modified. */
export function watchThumbnails(): void
{
	let current: string | null = null;
	let area: DOMRect | null = null;
	let scrolled: number = 0;
	const { host, wrapper, button }: ButtonHost = createHost("tldw-thumbnail", (): string | null => current);
	const hide: () => void = (): void =>
	{
		area = null;
		host.style.display = "none";
	};

	wrapper.className = "thumbnail";
	host.style.cssText = "position: fixed; z-index: 2147483000; display: none;";
	document.documentElement.append(host);
	document.addEventListener("mousemove", (event: MouseEvent): void =>
	{
		if (!(event.target instanceof Element) || event.target === host)
		{
			return;
		}

		const link: HTMLAnchorElement | null = thumbnailLink(event.target);

		if (!link)
		{
			if (area && !contains(area, event.clientX, event.clientY))
			{
				hide();
			}
			return;
		}
		area = link.getBoundingClientRect();
		scrolled = window.scrollY;
		const id: string | null = videoIdFrom(link.href);

		if (id && id !== current)
		{
			current = id;
			void check(button, id, (): string | null => current);
		}
		host.style.left = `${area.left + 6}px`;
		host.style.top = `${area.top + 6}px`;
		host.style.display = "block";
	}, true);
	window.addEventListener("scroll", (): void =>
	{
		if (window.scrollY !== scrolled)
		{
			hide();
		}
	}, { passive: true });
	document.addEventListener("yt-navigate-start", hide);
}

/** Places the button next to the like and share actions, or floating if YouTube's layout is not recognized. */
export function watchVideoPage(): void
{
	const { host, wrapper, button }: ButtonHost = createHost("tldw-video", (): string | null => videoIdFrom(location.href));
	let missingSince: number | null = null;
	let checked: string | null = null;
	const update: () => void = (): void =>
	{
		const id: string | null = videoIdFrom(location.href);

		if (!id)
		{
			host.remove();
			missingSince = null;
			return;
		}
		if (id !== checked)
		{
			checked = id;
			void check(button, id, (): string | null => videoIdFrom(location.href));
		}

		const actions: Element | null = location.pathname === "/watch" ? document.querySelector("ytd-watch-metadata #top-level-buttons-computed") : null;

		if (actions)
		{
			missingSince = null;
			if (host.parentElement !== actions)
			{
				wrapper.className = "watch";
				host.style.cssText = "display: flex; align-items: center;";
				actions.prepend(host);
			}

			const model: Element | null = actions.querySelector("button");

			if (model)
			{
				matchStyle(button, model);
			}
			return;
		}
		missingSince ??= Date.now();
		if (Date.now() - missingSince >= 3000 && host.parentElement !== document.documentElement)
		{
			wrapper.className = "floating";
			button.removeAttribute("style");
			host.style.cssText = "position: fixed; right: 16px; bottom: 16px; z-index: 2100;";
			document.documentElement.append(host);
		}
	};

	setInterval(update, 1000);
	update();
}
