<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BrandIcon from '#lib/components/BrandIcon.svelte';
	import LanguageDropdown from '#lib/components/LanguageDropdown.svelte';
	import ReportFlag from '#lib/components/ReportFlag.svelte';
	import UserMenu from '#lib/components/UserMenu.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		contentCatalog,
		createReportContext,
		getRepresentationCollection,
		getRepresentationsSection,
		getSection,
		findExplore,
		getTopic,
		REPRESENTATIONS_SECTION_ID
	} from '#lib/domain/index.ts';
	import {
		exploreLabel,
		representationCollectionTitle,
		sectionTitle,
		topicTitle
	} from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { reportingContextStore } from '#lib/state/reporting-context.svelte.ts';

	let { dueCount = 0 }: { dueCount?: number } = $props();

	const showBench = import.meta.env.DEV;

	function routeReportDetails(url: { pathname: string }): {
		topic?: string;
		activity?: string;
		step?: string;
		question?: string;
	} {
		const segments = url.pathname.split('/').filter(Boolean);
		if (segments[0] === 'topics' && segments[1]) {
			const topicId = decodeURIComponent(segments[1]);
			const topic = getTopic(contentCatalog, topicId);
			const collection = topic ? undefined : getRepresentationCollection(contentCatalog, topicId);
			const owner = topic
				? topicTitle(topic)
				: collection
					? representationCollectionTitle(collection)
					: undefined;
			const mode = segments[2];
			const activity =
				mode === 'tutorial'
					? m.activity_kind_tutorial()
					: mode === 'quiz'
						? m.activity_kind_quiz()
						: undefined;
			return { topic: owner, activity };
		}
		if (segments[0] === 'sections' && segments[1]) {
			const sectionId = decodeURIComponent(segments[1]);
			const section =
				sectionId === REPRESENTATIONS_SECTION_ID
					? getRepresentationsSection(contentCatalog)
					: getSection(contentCatalog, sectionId);
			return {
				topic: section ? sectionTitle(section) : undefined,
				activity: segments[2] === 'quiz' ? m.section_quiz_title() : undefined
			};
		}
		if (segments[0] === 'review') {
			return { activity: segments[1] === 'mixed' ? m.quiz_mixed_title() : m.review_title() };
		}
		if (segments[0] === 'custom-quiz') {
			return { topic: m.nav_custom_quiz(), activity: m.activity_kind_quiz() };
		}
		if (segments[0] === 'explore' && segments[1]) {
			const location = findExplore(contentCatalog, decodeURIComponent(segments[1]));
			if (location) {
				return {
					topic: sectionTitle(location.section),
					activity: exploreLabel(location.explore)
				};
			}
		}
		return {};
	}

	const reportContext = $derived.by(() => {
		const route = routeReportDetails(page.url);
		const active = reportingContextStore.details;
		return createReportContext({
			url: page.url.href,
			locale: getLocale(),
			topic: active.topic ?? route.topic,
			activity: active.activity ?? route.activity,
			step: active.step,
			question: active.question,
			selectedAnswer: active.selectedAnswer
		});
	});
</script>

<header class="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
	<div class="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
		<a
			href={resolve('/')}
			class="flex min-w-0 items-center gap-2.5 text-foreground no-underline"
			aria-label={m.app_title()}
		>
			<BrandIcon class="h-8 w-8" />
			<span class="hidden truncate text-base font-semibold tracking-tight sm:inline sm:text-lg">
				{m.app_title()}
			</span>
		</a>

		<div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
			<ReportFlag {reportContext} testId="report-flag" />
			{#if showBench}
				<Button
					href={resolve('/bench')}
					variant="ghost"
					size="sm"
					class="px-2 no-underline"
					data-testid="topbar-bench-link"
				>
					{m.bench_title()}
				</Button>
			{/if}
			<Button
				href={resolve('/about')}
				variant="ghost"
				size="sm"
				class="px-2 no-underline"
				data-testid="topbar-about-link"
			>
				{m.nav_about()}
			</Button>
			<LanguageDropdown />
			<UserMenu {dueCount} />
		</div>
	</div>
</header>
