import { interfaceLanguage, translate } from "./I18n.ts";

export interface NoticeAction
{
	label: string;
	run: (button: HTMLButtonElement) => void;
}

export interface NoticeOptions
{
	message: string;
	action?: NoticeAction;
	duration?: number;
	onClose?: () => void;
}

const STYLE: string = `
:host { all: initial; }
.card { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; box-sizing: border-box; overflow: hidden; width: max-content; max-width: min(320px, calc(100vw - 32px)); padding: 12px 16px; border-radius: 12px; background: #1f1f1f; color: #f5f5f5; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45); font: 14px/1.45 system-ui, sans-serif; animation: enter 0.18s ease-out; }
@keyframes enter { from { opacity: 0; transform: translateY(8px); } }
@media (prefers-reduced-motion: reduce) { .card { animation: none; } }
.row { display: flex; align-items: center; gap: 12px; }
p { margin: 0; text-align: justify; hyphens: auto; }
button { flex: none; cursor: pointer; border: 0; border-radius: 999px; padding: 0 12px; background: #f5f5f5; color: #111; font: 600 13px/22px system-ui, sans-serif; }
.timer { position: absolute; top: 0; left: 0; box-sizing: border-box; width: 100%; height: 12px; border-top: 2px solid #f5f5f5; border-radius: 12px 12px 0 0; pointer-events: none; animation: fill linear forwards; }
@keyframes fill { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
.card:hover .timer, .card:has(:focus-visible) .timer { animation-play-state: paused; }
`;

const HOST_ID: string = "tldw-notice";

let keeper: ReturnType<typeof setInterval> | undefined;

export function closeNotice(): void
{
	clearInterval(keeper);
	document.getElementById(HOST_ID)?.remove();
}

function createButton(action: NoticeAction): HTMLButtonElement
{
	const button: HTMLButtonElement = document.createElement("button");

	button.type = "button";
	button.textContent = action.label;
	button.addEventListener("click", (): void => { action.run(button); });
	return button;
}

/** The bar fills up until the message closes: hovering pauses it, and it does not run in a hidden tab. */
function createTimer(duration: number, expire: () => void): HTMLDivElement
{
	const timer: HTMLDivElement = document.createElement("div");

	timer.className = "timer";
	timer.style.animationDuration = `${duration}ms`;
	timer.addEventListener("animationend", expire);
	return timer;
}

/** Shows the extension's only on-page message box, replacing the previous one. Without a duration, it stays. */
export function showNotice(options: NoticeOptions): void
{
	closeNotice();

	const host: HTMLDivElement = document.createElement("div");
	const shadow: ShadowRoot = host.attachShadow({ mode: "open" });
	const style: HTMLStyleElement = document.createElement("style");
	const card: HTMLDivElement = document.createElement("div");
	const row: HTMLDivElement = document.createElement("div");
	const message: HTMLParagraphElement = document.createElement("p");

	host.id = HOST_ID;
	style.textContent = STYLE;
	card.className = "card";
	card.lang = interfaceLanguage();
	card.setAttribute("role", "status");
	row.className = "row";
	message.textContent = options.message;
	row.append(message);
	if (options.action)
	{
		row.append(createButton(options.action));
	}
	card.append(row);
	if (options.duration)
	{
		card.append(createTimer(options.duration, (): void =>
		{
			closeNotice();
			options.onClose?.();
		}));
	}
	shadow.append(style, card);
	document.documentElement.append(host);
	keeper = setInterval((): void =>
	{
		if (!host.isConnected)
		{
			document.documentElement.append(host);
		}
	}, 500);
}

/** The clipboard is only written here, after a click: either on a Copy button or on TLDW in copy mode. */
export async function copyText(text: string): Promise<void>
{
	await navigator.clipboard.writeText(text);
}

export function copyAction(text: string): NoticeAction
{
	return {
		label: translate("copy"),
		run: (button: HTMLButtonElement): void =>
		{
			copyText(text).then(
				(): void => { button.textContent = translate("copied"); },
				(error: unknown): void => { console.error("TLDW", error); }
			);
		}
	};
}
