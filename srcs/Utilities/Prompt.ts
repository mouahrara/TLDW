export interface Video
{
	id: string;
	title: string;
	description: string;
}

export interface PromptValues
{
	title: string;
	description: string;
	transcript: string;
	language: string;
}

const GAP: string = "[…]";

/** Replaces every placeholder in a single pass, so that braces found in a transcript are left untouched. */
export function buildPrompt(template: string, values: PromptValues): string
{
	return template.replace(/\{(title|description|transcript|language)\}/g, (_match: string, key: string): string => values[key as keyof PromptValues]);
}

/** Keeps the first and last quarters of the budget whole, then spreads what is left evenly over the middle. */
export function trimTranscript(transcript: string, budget: number): string
{
	if (transcript.length <= budget)
	{
		return transcript;
	}

	const lines: string[] = transcript.split("\n").flatMap((line: string): string[] => line.match(/.{1,1000}(\s|$)|.{1,1000}/g) ?? []);
	const kept: boolean[] = lines.map((): boolean => false);
	const cost: (index: number) => number = (index: number): number => (lines[index]?.length ?? 0) + 1;
	let used: number = GAP.length + 1;
	let first: number = 0;
	let last: number = lines.length - 1;

	for (let size: number = 0; first <= last && size + cost(first) <= budget / 4; first++)
	{
		size += cost(first);
		used += cost(first);
		kept[first] = true;
	}
	for (let size: number = 0; last >= first && size + cost(last) <= budget / 4; last--)
	{
		size += cost(last);
		used += cost(last);
		kept[last] = true;
	}

	const middle: number = lines.slice(first, last + 1).reduce((total: number, line: string): number => total + line.length + 1, 0);
	const ratio: number = Math.max(0, budget - used) / (middle || 1);
	let credit: number = 0;

	for (let index: number = first; index <= last; index++)
	{
		const price: number = cost(index) + GAP.length + 1;

		credit += cost(index) * ratio;
		if (credit >= price / 2 && used + price <= budget)
		{
			credit -= price;
			used += price;
			kept[index] = true;
		}
	}

	const result: string[] = [];

	lines.forEach((line: string, index: number): void =>
	{
		if (kept[index])
		{
			result.push(line.trim());
		}
		else if (result.at(-1) !== GAP)
		{
			result.push(GAP);
		}
	});
	return result.join("\n").slice(0, Math.max(0, budget));
}

/** Only the transcript is shortened, and only as much as needed for the prompt to fit. */
export function fitPrompt(template: string, values: PromptValues, limit: number): string
{
	const overhead: number = buildPrompt(template, { ...values, transcript: "" }).length;

	return buildPrompt(template, { ...values, transcript: trimTranscript(values.transcript, limit - overhead) });
}

/** Rough count: about four characters per token in alphabetic scripts, one in Chinese, Japanese or Indic ones. */
export function estimateTokens(text: string): number
{
	const dense: number = text.match(/[\u0900-\u0DFF\u0E00-\u0EFF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/g)?.length ?? 0;

	return Math.ceil(dense + (text.length - dense) / 4);
}

/** Converts a limit in tokens into characters, according to how dense this particular text is. */
export function characterLimit(text: string, maxTokens: number): number
{
	return Math.floor(text.length * maxTokens / Math.max(1, estimateTokens(text)));
}

export function languageName(code: string, locale: string): string
{
	const language: string = code.startsWith("zh") ? code : code.split("-")[0] ?? code;

	return new Intl.DisplayNames([locale], { type: "language" }).of(language) ?? language;
}
