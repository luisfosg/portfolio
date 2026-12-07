import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import {
	Responsive,
	verticalCompactor,
	type Layout,
	type LayoutItem,
} from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import '@styles/about-grid.css';

import { experiences } from '@lib/experience';
import { links } from '@lib/link-tree';
import { projects } from '@lib/projects';
import { quotes } from '@lib/quotes';
import {
	aboutExperienceRoles,
	aboutNow,
	aboutPrinciples,
	aboutProfile,
	aboutStack,
	type AboutAccent,
} from '@lib/about';

const STORAGE_KEY = 'about-grid-layout-v1';
const ROW_HEIGHT = 84;
const MARGIN = 12;

const CARD_IDS = [
	'hero',
	'stack',
	'days',
	'experience',
	'talkec',
	'quote',
	'projects',
	'links',
	'now',
	'principles',
] as const;

type CardId = (typeof CARD_IDS)[number];
type BreakpointName = 'lg' | 'md' | 'sm';
type LayoutsByBreakpoint = Record<BreakpointName, LayoutItem[]>;

const BREAKPOINTS = { lg: 1100, md: 880, sm: 0 } as const;
const COLS = { lg: 12, md: 10, sm: 8 } as const;

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/* -------------------------------------------------------------------------- */
/* Layout                                                                      */
/* -------------------------------------------------------------------------- */

const layoutItem = (i: CardId, x: number, y: number, w: number, h: number): LayoutItem => ({
	i,
	x,
	y,
	w,
	h,
	minW: w,
	minH: h,
});

const DEFAULT_LAYOUTS: LayoutsByBreakpoint = {
	lg: [
		layoutItem('hero', 0, 0, 5, 3),
		layoutItem('stack', 5, 0, 4, 3),
		layoutItem('days', 9, 0, 3, 3),
		layoutItem('experience', 0, 3, 4, 3),
		layoutItem('talkec', 4, 3, 3, 3),
		layoutItem('quote', 7, 3, 5, 3),
		layoutItem('projects', 0, 6, 5, 3),
		layoutItem('links', 5, 6, 3, 3),
		layoutItem('now', 8, 6, 4, 3),
		layoutItem('principles', 0, 9, 12, 2),
	],
	md: [
		layoutItem('hero', 0, 0, 5, 3),
		layoutItem('stack', 5, 0, 5, 3),
		layoutItem('days', 0, 3, 5, 3),
		layoutItem('experience', 5, 3, 5, 3),
		layoutItem('talkec', 0, 6, 5, 3),
		layoutItem('quote', 5, 6, 5, 3),
		layoutItem('projects', 0, 9, 10, 3),
		layoutItem('links', 0, 12, 5, 3),
		layoutItem('now', 5, 12, 5, 3),
		layoutItem('principles', 0, 15, 10, 2),
	],
	sm: [
		layoutItem('hero', 0, 0, 8, 3),
		layoutItem('days', 0, 3, 4, 3),
		layoutItem('now', 4, 3, 4, 3),
		layoutItem('stack', 0, 6, 8, 3),
		layoutItem('experience', 0, 9, 4, 3),
		layoutItem('talkec', 4, 9, 4, 3),
		layoutItem('quote', 0, 12, 8, 3),
		layoutItem('projects', 0, 15, 8, 3),
		layoutItem('links', 0, 18, 8, 3),
		layoutItem('principles', 0, 21, 8, 2),
	],
};

const cloneDefaultLayouts = (): LayoutsByBreakpoint => ({
	lg: DEFAULT_LAYOUTS.lg.map((item) => ({ ...item })),
	md: DEFAULT_LAYOUTS.md.map((item) => ({ ...item })),
	sm: DEFAULT_LAYOUTS.sm.map((item) => ({ ...item })),
});

const getBreakpoint = (width: number): BreakpointName =>
	width >= BREAKPOINTS.lg ? 'lg' : width >= BREAKPOINTS.md ? 'md' : 'sm';

const toNumber = (value: unknown, fallback: number, min: number): number =>
	typeof value === 'number' && Number.isFinite(value)
		? Math.max(min, Math.round(value))
		: fallback;

/** Restore a saved layout without losing cards added after it was saved. */
const restoreLayouts = (input: unknown): LayoutsByBreakpoint | null => {
	if (!input || typeof input !== 'object') return null;

	const saved = input as Record<string, unknown>;
	let foundAny = false;
	const next = {} as LayoutsByBreakpoint;

	for (const breakpoint of ['lg', 'md', 'sm'] as const) {
		const items = Array.isArray(saved[breakpoint]) ? (saved[breakpoint] as LayoutItem[]) : [];
		next[breakpoint] = DEFAULT_LAYOUTS[breakpoint].map((base) => {
			const match = items.find((item) => item && item.i === base.i);
			if (!match) return { ...base };
			foundAny = true;
			return {
				...base,
				x: toNumber(match.x, base.x, 0),
				y: toNumber(match.y, base.y, 0),
				w: toNumber(match.w, base.w, base.minW ?? 1),
				h: toNumber(match.h, base.h, base.minH ?? 1),
			};
		});
	}

	return foundAny ? next : null;
};

/* -------------------------------------------------------------------------- */
/* Small hooks                                                                 */
/* -------------------------------------------------------------------------- */

const useBogotaClock = (): string => {
	const [time, setTime] = useState('--:--');

	useEffect(() => {
		const formatter = new Intl.DateTimeFormat('es-CO', {
			timeZone: aboutProfile.timezone,
			hour: '2-digit',
			minute: '2-digit',
			hour12: false,
		});
		const update = () => setTime(formatter.format(new Date()));
		update();
		const interval = window.setInterval(update, 30_000);
		return () => window.clearInterval(interval);
	}, []);

	return time;
};

const useDaysSince = (isoDate: string): number => {
	const [days, setDays] = useState(0);

	useEffect(() => {
		const target = Math.max(
			0,
			Math.floor((Date.now() - new Date(`${isoDate}T00:00:00`).getTime()) / 86_400_000),
		);
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		if (reduceMotion) {
			setDays(target);
			return;
		}

		let frame = 0;
		const started = performance.now();
		const duration = 900;

		const tick = (now: number) => {
			const progress = Math.min(1, (now - started) / duration);
			const eased = 1 - (1 - progress) ** 3;
			setDays(Math.round(target * eased));
			if (progress < 1) frame = window.requestAnimationFrame(tick);
		};

		frame = window.requestAnimationFrame(tick);
		return () => window.cancelAnimationFrame(frame);
	}, [isoDate]);

	return days;
};

/* -------------------------------------------------------------------------- */
/* Card primitives                                                             */
/* -------------------------------------------------------------------------- */

type AccentStyles = {
	blob: string;
	chip: string;
	border: string;
	icon: string;
};

const ACCENTS: Record<AboutAccent, AccentStyles> = {
	blue: {
		blob: 'bg-blue-400/25 dark:bg-blue-500/20',
		chip: 'bg-blue-500/10 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300',
		border: 'hover:border-blue-300/80 dark:hover:border-blue-400/40',
		icon: 'text-blue-500 dark:text-blue-400',
	},
	indigo: {
		blob: 'bg-indigo-400/25 dark:bg-indigo-500/20',
		chip: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300',
		border: 'hover:border-indigo-300/80 dark:hover:border-indigo-400/40',
		icon: 'text-indigo-500 dark:text-indigo-400',
	},
	emerald: {
		blob: 'bg-emerald-400/25 dark:bg-emerald-500/20',
		chip: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
		border: 'hover:border-emerald-300/80 dark:hover:border-emerald-400/40',
		icon: 'text-emerald-500 dark:text-emerald-400',
	},
	amber: {
		blob: 'bg-amber-400/25 dark:bg-amber-500/20',
		chip: 'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300',
		border: 'hover:border-amber-300/80 dark:hover:border-amber-400/40',
		icon: 'text-amber-500 dark:text-amber-400',
	},
	rose: {
		blob: 'bg-rose-400/25 dark:bg-rose-500/20',
		chip: 'bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300',
		border: 'hover:border-rose-300/80 dark:hover:border-rose-400/40',
		icon: 'text-rose-500 dark:text-rose-400',
	},
	violet: {
		blob: 'bg-violet-400/25 dark:bg-violet-500/20',
		chip: 'bg-violet-500/10 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
		border: 'hover:border-violet-300/80 dark:hover:border-violet-400/40',
		icon: 'text-violet-500 dark:text-violet-400',
	},
	sky: {
		blob: 'bg-sky-400/25 dark:bg-sky-500/20',
		chip: 'bg-sky-500/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
		border: 'hover:border-sky-300/80 dark:hover:border-sky-400/40',
		icon: 'text-sky-500 dark:text-sky-400',
	},
	teal: {
		blob: 'bg-teal-400/25 dark:bg-teal-500/20',
		chip: 'bg-teal-500/10 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300',
		border: 'hover:border-teal-300/80 dark:hover:border-teal-400/40',
		icon: 'text-teal-500 dark:text-teal-400',
	},
	slate: {
		blob: 'bg-slate-400/25 dark:bg-slate-400/10',
		chip: 'bg-slate-500/10 text-slate-600 dark:bg-slate-400/10 dark:text-slate-300',
		border: 'hover:border-slate-300 dark:hover:border-slate-500/40',
		icon: 'text-slate-500 dark:text-slate-400',
	},
};

const CardShell = ({
	accent,
	children,
	minHeight,
	draggable = false,
}: {
	accent: AboutAccent;
	children: ReactNode;
	minHeight?: number;
	draggable?: boolean;
}) => {
	const styles = ACCENTS[accent];

	return (
		<article
			style={minHeight ? { minHeight } : undefined}
			className={`group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_18px_45px_-32px_rgb(15_23_42/0.5)] backdrop-blur-md transition-[border-color,box-shadow] duration-300 hover:shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_24px_55px_-32px_rgb(15_23_42/0.45)] dark:border-white/10 dark:bg-zinc-900/80 dark:hover:shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_28px_60px_-30px_rgb(0_0_0/0.75)] ${styles.border}`}
		>
			<span
				aria-hidden="true"
				className={`pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full blur-3xl ${styles.blob}`}
			/>
			<span
				aria-hidden="true"
				className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-white/20"
			/>
			<div className="relative flex h-full min-h-0 flex-col">{children}</div>
			{draggable && (
				<span
					aria-hidden="true"
					className="pointer-events-none absolute right-2 top-2 rounded-md p-1 text-slate-300 opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:text-zinc-600"
				>
					<span className="icon-[mdi--drag-vertical] block text-base" />
				</span>
			)}
		</article>
	);
};

const CardLabel = ({
	icon,
	accent,
	children,
}: {
	icon: string;
	accent: AboutAccent;
	children: ReactNode;
}) => (
	<p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-zinc-500">
		<span className={`${icon} ${ACCENTS[accent].icon} text-sm`} aria-hidden="true" />
		<span className="truncate">{children}</span>
	</p>
);

const Chip = ({ icon, children }: { icon: string; children: ReactNode }) => (
	<span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/60 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300">
		<span className={`${icon} text-[11px] text-slate-400 dark:text-zinc-500`} aria-hidden="true" />
		{children}
	</span>
);

const ArrowLink = ({
	href,
	children,
	external = false,
}: {
	href: string;
	children: ReactNode;
	external?: boolean;
}) => (
	<a
		href={href}
		target={external ? '_blank' : undefined}
		rel={external ? 'noreferrer' : undefined}
		className="about-no-drag inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
	>
		{children}
		<span className="icon-[mdi--arrow-top-right] text-xs" aria-hidden="true" />
	</a>
);

/* -------------------------------------------------------------------------- */
/* About grid                                                                  */
/* -------------------------------------------------------------------------- */

const AboutGrid = () => {
	const [width, setWidth] = useState(0);
	const [compact, setCompact] = useState(false);
	const [gridLayouts, setGridLayouts] = useState<LayoutsByBreakpoint>(cloneDefaultLayouts);
	const [quoteIndex, setQuoteIndex] = useState(0);

	const containerRef = useRef<HTMLDivElement>(null);
	const layoutsRef = useRef<LayoutsByBreakpoint>(gridLayouts);
	const breakpointRef = useRef<BreakpointName>('lg');
	const hydratedRef = useRef(false);

	const days = useDaysSince(aboutProfile.startDate);
	const clock = useBogotaClock();
	const quote = quotes[quoteIndex % quotes.length];

	const featuredProjects = projects.filter((project) =>
		['noteffy', 'iban-generator', 'qr-generator'].includes(project.slug),
	);

	const isGridReady = width > 0 && !compact;

	const saveLayouts = useCallback((layout: Layout) => {
		const breakpoint = breakpointRef.current;
		const nextLayouts = {
			...layoutsRef.current,
			[breakpoint]: layout.map((item) => ({ ...item })),
		};
		layoutsRef.current = nextLayouts;
		setGridLayouts(nextLayouts);

		if (!hydratedRef.current) return;

		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLayouts));
		} catch {
			/* Storage can be unavailable (private mode, quota); the grid still works. */
		}
	}, []);

	const resetLayout = () => {
		try {
			window.localStorage.removeItem(STORAGE_KEY);
		} catch {
			/* Ignore storage failures. */
		}

		const defaults = cloneDefaultLayouts();
		layoutsRef.current = defaults;
		setGridLayouts(defaults);
	};

	/* Measure the grid and hydrate the saved arrangement before paint on the client. */
	useIsomorphicLayoutEffect(() => {
		const element = containerRef.current;
		if (!element) return;

		let frame = 0;
		const update = () => {
			const nextWidth = Math.round(element.clientWidth);
			setWidth(nextWidth);
			setCompact(window.matchMedia('(max-width: 767px)').matches);
			breakpointRef.current = getBreakpoint(nextWidth);
		};

		update();

		const observer =
			typeof ResizeObserver !== 'undefined'
				? new ResizeObserver(() => {
						window.cancelAnimationFrame(frame);
						frame = window.requestAnimationFrame(update);
					})
				: null;

		observer?.observe(element);
		window.addEventListener('resize', update);

		try {
			const raw = window.localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const restored = restoreLayouts(JSON.parse(raw));
				if (restored) {
					layoutsRef.current = restored;
					setGridLayouts(restored);
				}
			}
		} catch {
			/* Corrupted or unavailable storage: keep the default layout. */
		}

		hydratedRef.current = true;

		return () => {
			window.cancelAnimationFrame(frame);
			observer?.disconnect();
			window.removeEventListener('resize', update);
		};
	}, []);

	/* Rotate the quote unless the visitor prefers less motion. */
	useEffect(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		const interval = window.setInterval(() => {
			setQuoteIndex((current) => (current + 1) % quotes.length);
		}, 9000);

		return () => window.clearInterval(interval);
	}, [quoteIndex]);

	const renderCard = (id: CardId, draggable: boolean): ReactNode => {
		const shared = { draggable };

		switch (id) {
			case 'hero':
				return (
					<CardShell accent="blue" {...shared}>
						<div className="flex items-start gap-3">
							<img
								src="/images/avatar.png"
								alt="Retrato de Luis Osorio"
								width={56}
								height={56}
								className="h-14 w-14 shrink-0 rounded-2xl border border-white/70 object-cover shadow-sm ring-1 ring-slate-200/80 dark:ring-white/10"
							/>
							<div className="min-w-0">
								<p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 dark:text-zinc-500">
									Hola, soy
								</p>
								<h2 className="truncate text-2xl font-bold leading-tight text-slate-900 dark:text-white">
									{aboutProfile.name}
								</h2>
								<p className="truncate text-xs font-medium text-blue-600 dark:text-blue-300">
									Full stack · JS &amp; TypeScript
								</p>
							</div>
						</div>

						<p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
							{aboutProfile.intro}
						</p>

						<div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
							<Chip icon="icon-[mdi--map-marker-outline]">{aboutProfile.location}</Chip>
							<Chip icon="icon-[mdi--clock-outline]">
								<span className="tabular-nums">{clock}</span>
								<span className="text-slate-400/80 dark:text-zinc-500/80">
									{aboutProfile.timezoneLabel}
								</span>
							</Chip>
							<ArrowLink href={`mailto:${aboutProfile.email}`}>Hablemos</ArrowLink>
						</div>
					</CardShell>
				);

			case 'stack':
				return (
					<CardShell accent="indigo" {...shared}>
						<CardLabel icon="icon-[mdi--code-tags]" accent="indigo">
							Mi stack
						</CardLabel>
						<div className="flex flex-1 flex-col justify-center gap-2">
							{aboutStack.map((group) => (
								<div key={group.label}>
									<p className="mb-1 text-[9px] uppercase tracking-[0.2em] text-slate-400/80 dark:text-zinc-600">
										{group.label}
									</p>
									<div className="flex flex-wrap gap-1">
										{group.items.map((item) => (
											<span
												key={item}
												className="rounded-full border border-slate-200/80 bg-slate-50/80 px-2 py-0.5 text-[10px] font-medium text-slate-600 transition-colors group-hover:border-indigo-200 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:group-hover:border-indigo-400/30"
											>
												{item}
											</span>
										))}
									</div>
								</div>
							))}
						</div>
					</CardShell>
				);

			case 'days':
				return (
					<CardShell accent="emerald" {...shared}>
						<CardLabel icon="icon-[mdi--rocket-launch-outline]" accent="emerald">
							En números
						</CardLabel>
						<div className="flex flex-1 flex-col justify-center">
							<p className="text-4xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
								{days.toLocaleString('es-CO')}
							</p>
							<p className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-400">
								días construyendo software
							</p>
							<p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-slate-400 dark:text-zinc-600">
								desde enero de 2023
							</p>
						</div>
					</CardShell>
				);

			case 'experience':
				return (
					<CardShell accent="amber" {...shared}>
						<CardLabel icon="icon-[mdi--briefcase-outline]" accent="amber">
							Trayectoria
						</CardLabel>
						<ol className="flex flex-1 flex-col justify-center gap-2.5">
							{experiences.map((experience) => {
								const start = new Date(`${experience.startDate}T00:00:00`).getFullYear();
								const end = experience.endDate
									? new Date(`${experience.endDate}T00:00:00`).getFullYear()
									: 'Hoy';
								const role = aboutExperienceRoles[experience.name] ?? '';

								const content = (
									<>
										<span
											className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-sm dark:bg-amber-400/10"
											aria-hidden="true"
										>
											<span className={experience.icon} />
										</span>
										<span className="min-w-0 flex-1">
											<span className="flex items-baseline justify-between gap-2">
												<span className="truncate text-xs font-semibold text-slate-700 dark:text-zinc-200">
													{experience.name}
												</span>
												<span className="shrink-0 text-[9px] tabular-nums text-slate-400 dark:text-zinc-600">
													{start} — {end}
												</span>
											</span>
											<span className="block truncate text-[10px] text-slate-400 dark:text-zinc-500">
												{role}
											</span>
										</span>
									</>
								);

								return (
									<li key={experience.name}>
										{experience.link ? (
											<a
												href={experience.link.url}
												target="_blank"
												rel="noreferrer"
												className="about-no-drag -mx-1 flex items-start gap-2 rounded-lg px-1 py-0.5 transition-colors hover:bg-amber-50/80 dark:hover:bg-amber-400/5"
											>
												{content}
											</a>
										) : (
											<div className="-mx-1 flex items-start gap-2 px-1 py-0.5">{content}</div>
										)}
									</li>
								);
							})}
						</ol>
					</CardShell>
				);

			case 'talkec':
				return (
					<CardShell accent="rose" {...shared}>
						<div className="flex items-center justify-between gap-2">
							<CardLabel icon="icon-[mdi--whatsapp]" accent="rose">
								Emprendimiento
							</CardLabel>
							<span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-rose-600 dark:bg-rose-400/10 dark:text-rose-300">
								Co-founder
							</span>
						</div>
						<div className="flex flex-1 flex-col justify-center">
							<p className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
								TalkEC<span className="text-rose-500">.</span>
							</p>
							<p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
								Comunicación empresarial con IA y WhatsApp. Chatbots, integraciones y APIs.
							</p>
						</div>
						<div className="mt-2">
							<ArrowLink href="https://talkec.tech/" external>
								talkec.tech
							</ArrowLink>
						</div>
					</CardShell>
				);

			case 'quote':
				return (
					<CardShell accent="violet" {...shared}>
						<CardLabel icon="icon-[mdi--format-quote-open]" accent="violet">
							Una idea que me representa
						</CardLabel>
						<blockquote className="flex flex-1 items-center">
							<p
								key={quoteIndex}
								className="fade-in-enter text-sm font-medium leading-relaxed text-slate-700 dark:text-zinc-200"
							>
								{quote.text}
							</p>
						</blockquote>
						<div className="mt-2 flex items-center justify-between gap-3">
							<p className="truncate text-[10px] text-slate-400 dark:text-zinc-500">
								{quote.author}
							</p>
							<div className="flex shrink-0 items-center gap-1">
								{quotes.map((item, index) => (
									<button
										key={item.author}
										type="button"
										aria-label={`Ver la frase ${index + 1} de ${quotes.length}`}
										aria-current={index === quoteIndex % quotes.length}
										onClick={() => setQuoteIndex(index)}
										className={`about-no-drag h-1.5 rounded-full transition-all ${
											index === quoteIndex % quotes.length
												? 'w-4 bg-violet-500 dark:bg-violet-400'
												: 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-zinc-700 dark:hover:bg-zinc-600'
										}`}
									/>
								))}
							</div>
						</div>
					</CardShell>
				);

			case 'projects':
				return (
					<CardShell accent="sky" {...shared}>
						<div className="flex items-center justify-between gap-2">
							<CardLabel icon="icon-[mdi--layers-outline]" accent="sky">
								Cosas que he construido
							</CardLabel>
							<ArrowLink href="/project">Ver todas</ArrowLink>
						</div>
						<ul className="flex flex-1 flex-col justify-center gap-1">
							{featuredProjects.map((project) => (
								<li key={project.id}>
									<a
										href={project.link ?? project.repository ?? '/project'}
										target={project.link ? '_blank' : undefined}
										rel={project.link ? 'noreferrer' : undefined}
										className="about-no-drag group/row -mx-1.5 flex items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-sky-50/80 dark:hover:bg-sky-400/5"
									>
										<img
											src={project.image}
											alt=""
											width={36}
											height={36}
											loading="lazy"
											className="h-9 w-9 shrink-0 rounded-lg border border-slate-200/80 object-cover dark:border-white/10"
										/>
										<span className="min-w-0 flex-1">
											<span className="block truncate text-xs font-semibold text-slate-700 dark:text-zinc-200">
												{project.name}
											</span>
											<span className="block truncate text-[10px] text-slate-400 dark:text-zinc-500">
												{project.shortDescription}
											</span>
										</span>
										<span
											className="icon-[mdi--arrow-top-right] shrink-0 text-sm text-slate-300 transition-colors group-hover/row:text-sky-500 dark:text-zinc-600"
											aria-hidden="true"
										/>
									</a>
								</li>
							))}
						</ul>
					</CardShell>
				);

			case 'links':
				return (
					<CardShell accent="slate" {...shared}>
						<CardLabel icon="icon-[mdi--link-variant]" accent="slate">
							Encuéntrame
						</CardLabel>
						<div className="grid flex-1 grid-cols-2 content-center gap-1.5">
							{links.map((link) => (
								<a
									key={link.name}
									href={link.link}
									target={link.samePage ? undefined : '_blank'}
									rel={link.samePage ? undefined : 'noreferrer'}
									className="about-no-drag flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/70 bg-white/50 p-1.5 transition-colors hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20 dark:hover:bg-white/[0.06]"
								>
									<span
										className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${link.background} ${link.color ?? 'text-white'}`}
										aria-hidden="true"
									>
										<span className={`${link.icon} ${link.iconSize ?? 'text-base'}`} />
									</span>
									<span className="min-w-0">
										<span className="block truncate text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
											{link.name}
										</span>
										<span className="block truncate text-[9px] text-slate-400 dark:text-zinc-500">
											{link.username}
										</span>
									</span>
								</a>
							))}
						</div>
					</CardShell>
				);

			case 'now':
				return (
					<CardShell accent="teal" {...shared}>
						<CardLabel icon="icon-[mdi--pulse]" accent="teal">
							Ahora mismo
						</CardLabel>
						<ul className="flex flex-1 flex-col justify-center gap-2.5">
							{aboutNow.map((entry, index) => (
								<li key={entry.title} className="flex items-start gap-2">
									<span className="relative mt-1 flex h-2 w-2 shrink-0">
										{index === 0 && (
											<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-60" />
										)}
										<span className="relative inline-flex h-2 w-2 rounded-full bg-teal-500 dark:bg-teal-400" />
									</span>
									<span className="min-w-0">
										<span className="block text-xs font-medium text-slate-700 dark:text-zinc-200">
											{entry.title}
										</span>
										<span className="block text-[10px] text-slate-400 dark:text-zinc-500">
											{entry.detail}
										</span>
									</span>
								</li>
							))}
						</ul>
					</CardShell>
				);

			case 'principles':
				return (
					<CardShell accent="slate" {...shared}>
						<div className="flex items-center justify-between gap-2">
							<CardLabel icon="icon-[mdi--compass-outline]" accent="slate">
								Cómo trabajo
							</CardLabel>
							<ArrowLink href="/contact">Hablemos</ArrowLink>
						</div>
						<div className="mt-1 flex flex-1 flex-col justify-center gap-2 sm:flex-row sm:gap-3">
							{aboutPrinciples.map((principle) => (
								<div
									key={principle.title}
									className="flex flex-1 items-start gap-2 rounded-xl border border-slate-200/60 bg-slate-50/60 p-2.5 dark:border-white/5 dark:bg-white/[0.03]"
								>
									<span
										className={`${principle.icon} mt-0.5 shrink-0 text-lg text-slate-500 dark:text-slate-400`}
										aria-hidden="true"
									/>
									<span className="min-w-0">
										<span className="block text-xs font-semibold text-slate-700 dark:text-zinc-200">
											{principle.title}
										</span>
										<span className="block text-[10px] leading-snug text-slate-400 dark:text-zinc-500">
											{principle.text}
										</span>
									</span>
								</div>
							))}
						</div>
					</CardShell>
				);

			default:
				return null;
		}
	};

	const fallbackSpans: Partial<Record<CardId, string>> = {
		hero: 'sm:col-span-2',
		stack: 'sm:col-span-2',
		quote: 'sm:col-span-2',
		projects: 'sm:col-span-2',
		principles: 'sm:col-span-2',
	};

	return (
		<section className="relative mx-auto w-full max-w-[1440px] px-4 pb-10 pt-6 md:px-6 md:pt-8">
			<header className="mb-6 flex flex-wrap items-end justify-between gap-4">
				<div>
					<p className="text-[10px] font-semibold uppercase tracking-[0.38em] text-slate-400 dark:text-zinc-500">
						Sobre mí
					</p>
					<h1 className="title mt-1 text-2xl font-bold uppercase tracking-[0.16em] text-slate-800 dark:text-white md:text-4xl">
						{aboutProfile.name}
					</h1>
					<p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 md:text-sm">
						{aboutProfile.role} · {aboutProfile.location}
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<span className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/60 px-3 py-1.5 text-[10px] font-medium text-slate-500 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-zinc-400 md:inline-flex">
						<span className="icon-[mdi--gesture-tap-hold] text-sm text-slate-400 dark:text-zinc-500" aria-hidden="true" />
						Arrastra, suelta y redimensiona
					</span>
					{isGridReady && (
						<button
							type="button"
							onClick={resetLayout}
							className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/60 px-3 py-1.5 text-[10px] font-semibold text-slate-500 backdrop-blur transition-colors hover:border-slate-300 hover:text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white"
						>
							<span className="icon-[mdi--restore] text-sm" aria-hidden="true" />
							Restablecer
						</button>
					)}
				</div>
			</header>

			<div ref={containerRef}>
				{isGridReady ? (
					<Responsive
						className="about-grid"
						width={width}
						layouts={gridLayouts}
						breakpoints={BREAKPOINTS}
						cols={COLS}
						rowHeight={ROW_HEIGHT}
						margin={[MARGIN, MARGIN]}
						containerPadding={[0, 0]}
						compactor={verticalCompactor}
						dragConfig={{
							enabled: true,
							threshold: 4,
							cancel: 'a, button, input, textarea, select, .about-no-drag',
							enableUserSelectHack: false,
						}}
						resizeConfig={{ enabled: true, handles: ['se'] }}
						onDragStop={saveLayouts}
						onResizeStop={saveLayouts}
					>
						{CARD_IDS.map((id) => (
							<div key={id} className="about-grid-item">
								{renderCard(id, true)}
							</div>
						))}
					</Responsive>
				) : (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{CARD_IDS.map((id) => (
							<div key={id} className={fallbackSpans[id] ?? ''}>
								{renderCard(id, false)}
							</div>
						))}
					</div>
				)}
			</div>
		</section>
	);
};

export default AboutGrid;
