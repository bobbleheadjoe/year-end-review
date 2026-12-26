import { moment as obsidianMoment } from "obsidian";

/**
 * The parts of Moment.js this plugin uses, typed here so the code doesn't depend on Moment's own
 * type package being installed. Obsidian ships Moment itself; only its types live elsewhere.
 */
export interface Moment {
	isValid(): boolean;
	month(): number;
	valueOf(): number;
	year(): number;
}

/** A parsing format: a format string, or Moment's own marker for ISO 8601. */
export type MomentFormat = string | { readonly __momentFormat: unique symbol };

export interface MomentFactory {
	(input?: string | number | Date, format?: MomentFormat | MomentFormat[], strict?: boolean): Moment;
	ISO_8601: MomentFormat;
}

export const moment = obsidianMoment as unknown as MomentFactory;
