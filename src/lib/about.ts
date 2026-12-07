export type AboutAccent =
	| 'blue'
	| 'indigo'
	| 'emerald'
	| 'amber'
	| 'rose'
	| 'violet'
	| 'sky'
	| 'teal'
	| 'slate';

export const aboutProfile = {
	name: 'Luis Osorio',
	handle: 'luisfosg',
	role: 'Desarrollador full stack · JavaScript & TypeScript',
	location: 'Colombia',
	timezone: 'America/Bogota',
	timezoneLabel: 'GMT-5',
	startDate: '2023-01-02',
	email: 'luisfosgdev@gmail.com',
	intro:
		'Construyo productos web de punta a punta: interfaces cuidadas, APIs sólidas y automatización que se lleva el trabajo repetitivo por delante.',
};

/** Stack grouped by where it lives in a product, not by buzzword count. */
export const aboutStack: { label: string; items: string[] }[] = [
	{ label: 'Frontend', items: ['React', 'Next.js', 'Angular', 'Astro', 'Tailwind'] },
	{ label: 'Backend', items: ['TypeScript', 'Node.js', 'NestJS', 'JavaScript'] },
	{ label: 'Datos e infra', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Docker', 'GCP'] },
];

/** Short role shown next to each job in the trajectory card. */
export const aboutExperienceRoles: Record<string, string> = {
	Freelance: 'Web · servidores VPS',
	TalkEC: 'Co-founder · IA + WhatsApp',
	'Outsourcing in Davinci Technologies S.A.S': 'Outsourcing · SCRUM',
	'Alpes Solutions S.A.S': 'Equipo · full stack',
};

export const aboutNow: { title: string; detail: string }[] = [
	{ title: 'Construyendo TalkEC', detail: 'IA conversacional sobre WhatsApp' },
	{ title: 'Explorando automatización', detail: 'Infra, integraciones y flujos' },
	{ title: 'Abierto a colaborar', detail: 'Productos web con impacto real' },
];

export const aboutPrinciples: { icon: string; title: string; text: string }[] = [
	{
		icon: 'icon-[mdi--broom]',
		title: 'Código limpio',
		text: 'Legible hoy, mantenible mañana.',
	},
	{
		icon: 'icon-[mdi--sitemap-outline]',
		title: 'Arquitectura sólida',
		text: 'Decisiones simples que escalan.',
	},
	{
		icon: 'icon-[mdi--rocket-launch-outline]',
		title: 'Producto real',
		text: 'Menos ruido, más utilidad.',
	},
];
