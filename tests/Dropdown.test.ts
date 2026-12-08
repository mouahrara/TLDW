import { beforeEach, describe, expect, it } from "vitest";
import { createDropdown } from "../srcs/Utilities/Dropdown.ts";

describe("dropdown", (): void =>
{
	let root: HTMLElement;
	let chosen: string[];

	function press(key: string): void
	{
		document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
	}

	beforeEach((): void =>
	{
		root = document.createElement("div");
		chosen = [];
		document.body.replaceChildren(root);
		createDropdown(root, [{ value: "en", label: "English" }, { value: "fr", label: "Français" }], "en", (value: string): void => { chosen.push(value); });
	});

	it("selects with the keyboard", (): void =>
	{
		root.querySelector("button")?.click();
		press("ArrowDown");
		press("Enter");
		expect(chosen).toEqual(["fr"]);
		expect(root.querySelector("button")?.textContent).toBe("Français");
		expect(root.classList.contains("open")).toBe(false);
	});

	it("closes with Escape or a click elsewhere", (): void =>
	{
		root.querySelector("button")?.click();
		press("Escape");
		expect(root.classList.contains("open")).toBe(false);
		root.querySelector("button")?.click();
		document.body.click();
		expect(root.classList.contains("open")).toBe(false);
		expect(chosen).toEqual([]);
	});
});
