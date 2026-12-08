import type { Video } from "../Utilities/Prompt.ts";
import { waitFor, withTimeout } from "../Utilities/Wait.ts";

export interface CaptionTrack
{
	baseUrl: string;
	languageCode: string;
	kind?: string;
}

export interface Captions
{
	captionTracks?: CaptionTrack[];
	audioTracks?: { audioTrackId?: string }[];
	defaultAudioTrackIndex?: number;
}

export interface PlayerResponse
{
	playabilityStatus?: { status?: string };
	videoDetails?: { title?: string; shortDescription?: string };
	captions?: { playerCaptionsTracklistRenderer?: Captions };
}

export interface CaptionEvent
{
	tStartMs?: number;
	segs?: { utf8?: string }[];
}

export interface CaptionEvents
{
	events?: CaptionEvent[];
}

export interface Segment
{
	start: number;
	text: string;
}

export interface Transcript
{
	video: Video;
	text: string;
}

const CLIENT: { clientName: string; clientVersion: string } = { clientName: "ANDROID", clientVersion: "20.10.38" };
const TIMEOUT: number = 20000;

/** Links are of no use to a summary, take room in the prompt and get rewritten by some editors. */
export function cleanDescription(description: string): string
{
	return description.replace(/https?:\/\/\S+/g, "").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}

export function videoFor(id: string, title: string, description: string): Video
{
	return { id, title, description: cleanDescription(description) };
}

export function videoIdFrom(href: string): string | null
{
	const url: URL = new URL(href, "https://www.youtube.com");
	const id: string | null = url.pathname === "/watch" ? url.searchParams.get("v") : (/^\/(?:shorts|live)\/([^/]+)/.exec(url.pathname)?.[1] ?? null);

	return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Dubbed videos have a caption track per language: the original audio, suffixed ".4", tells which to read. */
export function spokenLanguage(captions: Captions): string | undefined
{
	const audio: { audioTrackId?: string } | undefined = captions.audioTracks?.find((track: { audioTrackId?: string }): boolean => track.audioTrackId?.endsWith(".4") ?? false)
		?? captions.audioTracks?.[captions.defaultAudioTrackIndex ?? 0];
	const automatic: CaptionTrack[] = captions.captionTracks?.filter((track: CaptionTrack): boolean => track.kind === "asr") ?? [];

	return audio?.audioTrackId?.split(/[.-]/)[0] ?? (automatic.length === 1 ? automatic[0]?.languageCode.split("-")[0] : undefined);
}

/** A human-written track in the spoken language is preferred over speech recognition. */
export function chooseTrack(captions: Captions): CaptionTrack | undefined
{
	const tracks: CaptionTrack[] = captions.captionTracks ?? [];
	const language: string | undefined = spokenLanguage(captions);
	const spoken: CaptionTrack[] = tracks.filter((track: CaptionTrack): boolean => track.languageCode.split("-")[0] === language);

	return spoken.find((track: CaptionTrack): boolean => track.kind !== "asr")
		?? spoken[0]
		?? tracks.find((track: CaptionTrack): boolean => track.kind !== "asr")
		?? tracks[0];
}

function timestamp(milliseconds: number): string
{
	const total: number = Math.floor(milliseconds / 1000);
	const hours: number = Math.floor(total / 3600);
	const minutes: string = String(Math.floor(total / 60) % 60).padStart(hours ? 2 : 1, "0");
	const seconds: string = String(total % 60).padStart(2, "0");

	return hours ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}

/** Paragraphs of about 30 seconds, ending on a sentence when possible; ">>" marks a change of speaker. */
export function formatTranscript(segments: Segment[]): string
{
	const paragraphs: { start: number; text: string }[] = [];

	for (const segment of segments)
	{
		const text: string = segment.text.replace(/\s+/g, " ").trim();
		const current: Segment | undefined = paragraphs.at(-1);

		if (text === "")
		{
			continue;
		}

		const elapsed: number = current ? segment.start - current.start : 0;

		if (!current || text.startsWith(">>") || elapsed >= 60000 || (elapsed >= 30000 && /[.!?…。！？]$/.test(current.text)))
		{
			paragraphs.push({ start: segment.start, text });
		}
		else
		{
			current.text += ` ${text}`;
		}
	}
	return paragraphs.map((paragraph: Segment): string => `[${timestamp(paragraph.start)}] ${paragraph.text}`).join("\n");
}

export function parseCaptions(captions: CaptionEvents): string
{
	return formatTranscript((captions.events ?? []).map((event: CaptionEvent): Segment => ({
		start: event.tStartMs ?? 0,
		text: (event.segs ?? []).map((segment: { utf8?: string }): string => segment.utf8 ?? "").join("")
	})));
}

async function request(url: string, body?: string): Promise<unknown>
{
	const response: Response = await fetch(url, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body });

	if (!response.ok)
	{
		throw new Error(`YouTube answered ${response.status}`);
	}

	const text: string = await response.text();

	if (text === "")
	{
		throw new Error("YouTube returned an empty answer");
	}
	return JSON.parse(text) as unknown;
}

const players: Map<string, Promise<PlayerResponse>> = new Map<string, Promise<PlayerResponse>>();

/** Cached, since the button already asks for it to know whether the video has a transcript. */
async function player(videoId: string): Promise<PlayerResponse>
{
	let response: Promise<PlayerResponse> | undefined = players.get(videoId);

	if (!response)
	{
		response = withTimeout(request(`${location.origin}/youtubei/v1/player?prettyPrint=false`, JSON.stringify({ context: { client: CLIENT }, videoId })), TIMEOUT) as Promise<PlayerResponse>;
		players.set(videoId, response);
		response.catch((): void => { players.delete(videoId); });
	}
	return await response;
}

function trackOf(response: PlayerResponse): CaptionTrack | undefined
{
	return response.playabilityStatus?.status === "OK" ? chooseTrack(response.captions?.playerCaptionsTracklistRenderer ?? {}) : undefined;
}

/** Only a clear answer from YouTube disables the button: a failed check leaves it usable. */
export async function hasTranscript(videoId: string): Promise<boolean>
{
	try
	{
		return trackOf(await player(videoId)) !== undefined;
	}
	catch
	{
		return true;
	}
}

async function fromPlayer(videoId: string): Promise<Transcript>
{
	const response: PlayerResponse = await player(videoId);
	const track: CaptionTrack | undefined = trackOf(response);

	if (!track)
	{
		throw new Error("No transcript");
	}

	const url: URL = new URL(track.baseUrl, location.origin);

	url.searchParams.set("fmt", "json3");

	const text: string = parseCaptions(await request(url.href) as CaptionEvents);

	if (text === "")
	{
		throw new Error("Empty transcript");
	}
	return { video: videoFor(videoId, response.videoDetails?.title ?? videoId, response.videoDetails?.shortDescription ?? ""), text };
}

export function readPanel(root: ParentNode): string
{
	return formatTranscript([...root.querySelectorAll("transcript-segment-view-model, ytd-transcript-segment-renderer")].map((segment: Element): Segment =>
	{
		const time: string = segment.querySelector(".ytwTranscriptSegmentViewModelTimestamp, .segment-timestamp")?.textContent.trim() ?? "0";

		return {
			start: time.split(":").reduce((total: number, part: string): number => total * 60 + Number(part), 0) * 1000,
			text: segment.querySelector("span[role='text'], .segment-text")?.textContent ?? ""
		};
	}));
}

/** Fallback for the watch page: opens YouTube's own transcript panel and reads it. */
async function fromPanel(videoId: string): Promise<Transcript | null>
{
	if (videoIdFrom(location.href) !== videoId)
	{
		return null;
	}

	const button: HTMLButtonElement | null = document.querySelector<HTMLButtonElement>("ytd-video-description-transcript-section-renderer button");

	if (!button)
	{
		return null;
	}
	button.click();

	const text: string | null = await waitFor((): string => readPanel(document), 10000);
	const title: string = document.querySelector("ytd-watch-metadata h1")?.textContent.trim() ?? document.title;
	const description: string = document.querySelector("ytd-watch-metadata #description-inline-expander")?.textContent.trim() ?? "";

	return text ? { video: videoFor(videoId, title, description), text } : null;
}

export async function fetchTranscript(videoId: string): Promise<Transcript>
{
	try
	{
		return await withTimeout(fromPlayer(videoId), TIMEOUT);
	}
	catch (error: unknown)
	{
		const fallback: Transcript | null = await fromPanel(videoId);

		if (fallback)
		{
			return fallback;
		}
		throw error;
	}
}
