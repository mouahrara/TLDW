export interface Choice
{
	value: string;
	label: string;
}

/** A listbox that can be styled and animated, unlike the one of a native select. */
export function createDropdown(root: HTMLElement, choices: Choice[], selected: string, select: (value: string) => void): void
{
	const button: HTMLButtonElement = document.createElement("button");
	const list: HTMLUListElement = document.createElement("ul");
	const options: HTMLLIElement[] = choices.map((choice: Choice): HTMLLIElement =>
	{
		const option: HTMLLIElement = document.createElement("li");

		option.setAttribute("role", "option");
		option.setAttribute("aria-selected", String(choice.value === selected));
		option.tabIndex = -1;
		option.dataset["value"] = choice.value;
		option.textContent = choice.label;
		return option;
	});
	const toggle: (open: boolean) => void = (open: boolean): void =>
	{
		root.classList.toggle("open", open);
		button.setAttribute("aria-expanded", String(open));
	};
	const choose: (option: HTMLLIElement) => void = (option: HTMLLIElement): void =>
	{
		options.forEach((other: HTMLLIElement): void => { other.setAttribute("aria-selected", String(other === option)); });
		button.textContent = option.textContent;
		toggle(false);
		button.focus();
		select(option.dataset["value"] ?? "");
	};
	const focus: (index: number) => void = (index: number): void =>
	{
		options[(index + options.length) % options.length]?.focus();
	};

	button.type = "button";
	button.setAttribute("aria-haspopup", "listbox");
	button.setAttribute("aria-expanded", "false");
	button.textContent = choices.find((choice: Choice): boolean => choice.value === selected)?.label ?? "";
	list.setAttribute("role", "listbox");
	list.append(...options);
	root.append(button, list);
	button.addEventListener("click", (): void =>
	{
		const open: boolean = !root.classList.contains("open");

		toggle(open);
		if (open)
		{
			options.find((option: HTMLLIElement): boolean => option.getAttribute("aria-selected") === "true")?.focus();
		}
	});
	options.forEach((option: HTMLLIElement): void => { option.addEventListener("click", (): void => { choose(option); }); });
	root.addEventListener("keydown", (event: KeyboardEvent): void =>
	{
		const index: number = options.indexOf(event.target as HTMLLIElement);
		const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 };
		const target: number | undefined = moves[event.key];
		const option: HTMLLIElement | undefined = options[index];

		if (event.key === "Escape")
		{
			toggle(false);
			button.focus();
		}
		else if (option && (event.key === "Enter" || event.key === " "))
		{
			event.preventDefault();
			choose(option);
		}
		else if (target !== undefined && root.classList.contains("open"))
		{
			event.preventDefault();
			focus(target);
		}
	});
	document.addEventListener("click", (event: MouseEvent): void =>
	{
		if (!root.contains(event.target as Node))
		{
			toggle(false);
		}
	});
	root.addEventListener("focusout", (event: FocusEvent): void =>
	{
		if (event.relatedTarget && !root.contains(event.relatedTarget as Node))
		{
			toggle(false);
		}
	});
}
