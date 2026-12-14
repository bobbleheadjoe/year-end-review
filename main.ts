import { Notice, Plugin } from "obsidian";
import { reviewYear } from "./src/content";
import { ReviewModal } from "./src/modal";
import { ensureReviewNote } from "./src/note";

export default class YearEndReviewPlugin extends Plugin {
	/** The open window, kept so tests and other commands can reach it. */
	modal: ReviewModal | null = null;

	async onload() {
		this.addRibbonIcon("notebook-pen", "Start my year-end review", () => void this.start());
		this.addCommand({
			id: "start",
			name: "Start my year-end review",
			callback: () => void this.start(),
		});
	}

	async start(year = reviewYear()): Promise<ReviewModal | null> {
		try {
			const file = await ensureReviewNote(this.app, year);
			this.modal?.close();
			const modal = new ReviewModal(this.app, file, year);
			this.modal = modal;
			const close = modal.onClose.bind(modal);
			modal.onClose = () => {
				close();
				if (this.modal === modal) this.modal = null;
			};
			modal.open();
			return modal;
		} catch (e) {
			console.error("Year-End Review: couldn't start", e);
			new Notice("Year-End Review couldn't open your review note. The developer console (Cmd+Option+I) has the details.");
			return null;
		}
	}
}
