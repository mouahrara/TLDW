export class TimeoutError extends Error {}

export async function sleep(milliseconds: number): Promise<void>
{
	await new Promise<void>((resolve: () => void): void =>
	{
		setTimeout(resolve, milliseconds);
	});
}

/** Reacts to page changes as they happen; the timer only covers changes that leave the DOM untouched. */
export async function waitFor<T>(probe: () => T | null | undefined | false, timeout: number): Promise<T | null>
{
	return await new Promise<T | null>((resolve: (value: T | null) => void): void =>
	{
		const finish: (value: T | null) => void = (value: T | null): void =>
		{
			observer.disconnect();
			clearInterval(interval);
			clearTimeout(timer);
			resolve(value);
		};
		const check: () => void = (): void =>
		{
			const result: T | null | undefined | false = probe();

			if (result)
			{
				finish(result);
			}
		};
		const observer: MutationObserver = new MutationObserver(check);
		const interval: ReturnType<typeof setInterval> = setInterval(check, 100);
		const timer: ReturnType<typeof setTimeout> = setTimeout((): void => { finish(null); }, timeout);

		observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true });
		check();
	});
}

export async function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T>
{
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout: Promise<never> = new Promise<never>((_resolve: (value: never) => void, reject: (reason: Error) => void): void =>
	{
		timer = setTimeout((): void => { reject(new TimeoutError()); }, milliseconds);
	});

	try
	{
		return await Promise.race([promise, timeout]);
	}
	finally
	{
		clearTimeout(timer);
	}
}
