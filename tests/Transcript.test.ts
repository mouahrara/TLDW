import { describe, expect, it } from "vitest";
import { chooseTrack, cleanDescription, formatTranscript, parseCaptions, readPanel, videoIdFrom, type Captions, type CaptionTrack } from "../srcs/Youtube/Transcript.ts";

function track(languageCode: string, kind?: string): CaptionTrack
{
	return { baseUrl: languageCode, languageCode, ...kind ? { kind } : {} };
}

describe("videoIdFrom", (): void =>
{
	it("reads watch, shorts and live links", (): void =>
	{
		expect(videoIdFrom("/watch?v=dQw4w9WgXcQ&t=3")).toBe("dQw4w9WgXcQ");
		expect(videoIdFrom("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
		expect(videoIdFrom("/live/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
	});

	it("rejects other pages", (): void =>
	{
		expect(videoIdFrom("/@channel")).toBeNull();
		expect(videoIdFrom("/watch?v=short")).toBeNull();
	});
});

describe("chooseTrack", (): void =>
{
	it("reads the original language of a dubbed video", (): void =>
	{
		const captions: Captions = {
			captionTracks: [track("bn", "asr"), track("en", "asr"), track("fr", "asr")],
			audioTracks: [{ audioTrackId: "bn.10" }, { audioTrackId: "en-US.4" }],
			defaultAudioTrackIndex: 0
		};

		expect(chooseTrack(captions)?.languageCode).toBe("en");
	});

	it("prefers a written track in the spoken language", (): void =>
	{
		expect(chooseTrack({ captionTracks: [track("de"), track("en", "asr"), track("en-GB")] })?.languageCode).toBe("en-GB");
	});

	it("falls back to the automatic track, then to any track", (): void =>
	{
		expect(chooseTrack({ captionTracks: [track("de"), track("ja", "asr")] })?.languageCode).toBe("ja");
		expect(chooseTrack({ captionTracks: [track("de")] })?.languageCode).toBe("de");
		expect(chooseTrack({})).toBeUndefined();
	});
});

describe("transcript parsing", (): void =>
{
	it("joins caption segments into timed paragraphs", (): void =>
	{
		expect(parseCaptions({ events: [{ tStartMs: 1000, segs: [{ utf8: "Hello" }, { utf8: " world" }] }, {}, { tStartMs: 2000, segs: [{ utf8: "\n" }] }, { tStartMs: 3000, segs: [{ utf8: "again" }] }] }))
			.toBe("[0:01] Hello world again");
	});

	it("starts a paragraph after a sentence, after a minute or on a new speaker", (): void =>
	{
		expect(formatTranscript([{ start: 0, text: "One." }, { start: 31000, text: "two" }, { start: 92000, text: "three" }, { start: 93000, text: ">> four" }, { start: 3723000, text: "five" }]))
			.toBe("[0:00] One.\n[0:31] two\n[1:32] three\n[1:33] >> four\n[1:02:03] five");
	});

	it("reads YouTube's transcript panel", (): void =>
	{
		document.body.innerHTML = '<transcript-segment-view-model><div class="ytwTranscriptSegmentViewModelTimestamp">1:05</div><span role="text">Hello</span></transcript-segment-view-model><ytd-transcript-segment-renderer><div class="segment-timestamp">1:07</div><div class="segment-text"> world </div></ytd-transcript-segment-renderer>';
		expect(readPanel(document)).toBe("[1:05] Hello world");
	});
});

describe("cleanDescription", (): void =>
{
	it("removes links but keeps chapters", (): void =>
	{
		expect(cleanDescription("Shop: https://example.com/x\n\n\n\n0:00 Intro\n1:20 End")).toBe("Shop:\n\n0:00 Intro\n1:20 End");
	});
});
