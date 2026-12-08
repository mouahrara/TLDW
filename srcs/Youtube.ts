import { api } from "./Utilities/Api.ts";
import { syncLocale } from "./Utilities/Locale.ts";
import { labelButtons, watchThumbnails, watchVideoPage } from "./Youtube/Buttons.ts";

async function relabel(): Promise<void>
{
	await syncLocale();
	labelButtons();
}

watchThumbnails();
watchVideoPage();
labelButtons();
api.storage.onChanged.addListener((_changes: object, area: string): void =>
{
	if (area === "local")
	{
		void relabel();
	}
});
void relabel();
