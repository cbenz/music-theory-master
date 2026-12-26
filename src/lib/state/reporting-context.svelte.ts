export type ActiveReportDetails = {
	topic?: string;
	activity?: string;
	step?: string;
	question?: string;
	selectedAnswer?: string;
};

class ReportingContextStore {
	#owner: symbol | null = null;
	details = $state<ActiveReportDetails>({});

	set(owner: symbol, details: ActiveReportDetails): void {
		this.#owner = owner;
		this.details = details;
	}

	clear(owner: symbol): void {
		if (this.#owner !== owner) return;
		this.#owner = null;
		this.details = {};
	}
}

export const reportingContextStore = new ReportingContextStore();
