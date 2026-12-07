'use client';

import {
  useState,
  useCallback,
  type FormEvent,
  type ReactNode,
} from 'react';
import emailjs from '@emailjs/browser';

import TiltCard from '@components/react/TiltCard';

type Status = 'idle' | 'sending' | 'success' | 'error';

type FieldErrors = {
  from_name?: string;
  from_email?: string;
  subject?: string;
  message?: string;
};

type FormData = {
  from_name: string;
  from_email: string;
  subject: string;
  message: string;
};

const initialData: FormData = {
  from_name: '',
  from_email: '',
  subject: '',
  message: '',
};

const SERVICE_ID = import.meta.env.PUBLIC_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = import.meta.env.PUBLIC_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = import.meta.env.PUBLIC_EMAILJS_PUBLIC_KEY;

const CONTACT_EMAIL = 'luisfosgdev@gmail.com';
const MESSAGE_MAX = 500;

const validate = (data: FormData): FieldErrors => {
  const errors: FieldErrors = {};

  if (!data.from_name.trim()) {
    errors.from_name = 'El nombre es requerido';
  }

  if (!data.from_email.trim()) {
    errors.from_email = 'El email es requerido';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.from_email)) {
    errors.from_email = 'Ingresa un email válido';
  }

  if (!data.subject.trim()) {
    errors.subject = 'El asunto es requerido';
  }

  if (!data.message.trim()) {
    errors.message = 'El mensaje es requerido';
  } else if (data.message.length > MESSAGE_MAX) {
    errors.message = `Máximo ${MESSAGE_MAX} caracteres`;
  }

  return errors;
};

const RequiredDot = () => (
  <span className="ml-0.5 text-red-500" aria-hidden="true">
    *
  </span>
);

const Label = ({
  htmlFor,
  children,
  className = 'mb-1',
}: {
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) => (
  <label
    htmlFor={htmlFor}
    className={`block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400 ${className}`.trim()}
  >
    {children}
  </label>
);

const FieldError = ({ message }: { message?: string }) =>
  message ? (
    <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500 dark:text-red-400">
      <span className="icon-[ph--warning-circle] shrink-0 text-xs" aria-hidden="true" />
      {message}
    </p>
  ) : null;

const socials = [
  {
    href: 'https://github.com/luisfosg',
    label: 'GitHub',
    icon: 'icon-[ph--github-logo]',
    hover:
      'hover:border-slate-400/70 hover:text-slate-900 dark:hover:border-zinc-500 dark:hover:text-white',
  },
  {
    href: 'https://www.linkedin.com/in/luisfosg/',
    label: 'LinkedIn',
    icon: 'icon-[bi--linkedin]',
    hover:
      'hover:border-blue-400/70 hover:text-blue-600 dark:hover:border-blue-400/60 dark:hover:text-blue-400',
  },
  {
    href: 'https://x.com/luisfosg_',
    label: 'X / Twitter',
    icon: 'icon-[akar-icons--x-fill]',
    hover:
      'hover:border-slate-400/70 hover:text-slate-900 dark:hover:border-zinc-500 dark:hover:text-white',
  },
  {
    href: `mailto:${CONTACT_EMAIL}`,
    label: 'Email',
    icon: 'icon-[mdi-light--email]',
    hover:
      'hover:border-blue-400/70 hover:text-blue-600 dark:hover:border-blue-400/60 dark:hover:text-blue-400',
  },
];

const ContactForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>(initialData);
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));

      if (errors[name as keyof FieldErrors]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [errors],
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setTouched((prev) => ({ ...prev, [name]: true }));

      const fieldData = { ...formData, [name]: value };
      const fieldErrors = validate(fieldData);
      setErrors((prev) => ({ ...prev, [name]: fieldErrors[name as keyof FieldErrors] }));
    },
    [formData],
  );

  const handleSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      const validationErrors = validate(formData);
      setErrors(validationErrors);
      setTouched({ from_name: true, from_email: true, subject: true, message: true });

      if (Object.keys(validationErrors).length > 0) return;

      setStatus('sending');

      emailjs
        .send(SERVICE_ID, TEMPLATE_ID, formData, { publicKey: PUBLIC_KEY })
        .then(() => {
          setStatus('success');
          setFormData(initialData);
          setTouched({});
          setErrors({});
        })
        .catch(() => {
          setStatus('error');
        });
    },
    [formData],
  );

  const fieldClass = (name: keyof FormData, extra = '') => {
    const hasError = Boolean(touched[name] && errors[name]);
    const base =
      'w-full rounded-xl border bg-white/80 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 shadow-sm outline-none transition-[border-color,box-shadow,background-color] duration-150 ease-out placeholder:text-slate-400 focus:bg-white dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500 dark:focus:bg-white/[0.06]';
    const border = hasError
      ? 'border-red-400 focus:border-red-400 focus:ring-4 focus:ring-red-500/15 dark:border-red-500/70'
      : 'border-slate-200/90 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-white/10 dark:hover:border-white/20 dark:focus:border-blue-400/80';
    return `${base} ${border} ${extra}`.trim();
  };

  const iconClass =
    'pointer-events-none absolute left-3 text-base text-slate-400 transition-colors duration-150 ease-out group-focus-within:text-blue-500 dark:text-zinc-500 dark:group-focus-within:text-blue-400';

  return (
    <TiltCard
      stageClassName="flex flex-1 w-full items-center justify-center p-3 sm:p-5 lg:p-6"
      className="w-full max-w-4xl rounded-[24px] lg:rounded-[28px]"
    >
      {/* Frosted glass surface separated from .tilt-card so preserve-3d works on children */}
      <div
        className="tilt-card-surface pointer-events-none absolute inset-0 rounded-[inherit] border border-white/80 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/85"
        aria-hidden="true"
      />
      <div className="tilt-glare" aria-hidden="true" />
      <div className="tilt-border-glow" aria-hidden="true" />

      {/* Counter-parallax ambient glows and subtle architectural accents clipped to the card */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        aria-hidden="true"
      >
        <div className="tilt-depth-back absolute -right-20 -top-24 h-60 w-60 rounded-full bg-blue-400/20 blur-3xl dark:bg-blue-500/15" />
        <div className="tilt-depth-back absolute -bottom-24 -left-20 h-60 w-60 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-500/15" />
        <div className="tilt-depth-back absolute -bottom-16 -right-16 h-48 w-48 rounded-full border border-blue-500/10 dark:border-blue-400/10" />
        <div className="tilt-depth-back absolute -bottom-8 -right-8 h-32 w-32 rounded-full border border-indigo-500/10 dark:border-indigo-400/10" />
      </div>

      {/* Main 2-column content grid */}
      <div className="tilt-depth-preserve relative z-10 grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12 lg:gap-8 lg:p-7">
        {/* Left column: identity, location/response info, and social links */}
        <div className="tilt-depth-preserve flex flex-col justify-between gap-6 lg:col-span-5 lg:border-r lg:border-slate-200/70 lg:pr-7 dark:lg:border-white/10">
          <header className="tilt-depth-front">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              Contacto
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl lg:text-4xl">
              Hablemos
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              Cuéntame tu idea o proyecto y te responderé pronto.
            </p>
          </header>

          <div className="tilt-depth-mid hidden flex-col gap-2.5 rounded-xl border border-slate-200/70 bg-slate-50/60 p-3.5 text-xs text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.025] dark:text-zinc-400 lg:flex">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:bg-blue-400/10 dark:text-blue-400">
                <span className="icon-[ph--map-pin] text-sm" aria-hidden="true" />
              </span>
              <span className="font-medium text-slate-700 dark:text-zinc-300">
                Colombia · Trabajo remoto
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400">
                <span className="icon-[ph--clock] text-sm" aria-hidden="true" />
              </span>
              <span className="font-medium text-slate-700 dark:text-zinc-300">
                Respuesta habitual &lt; 24h
              </span>
            </div>
          </div>

          <div className="tilt-depth-mid">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-zinc-500">
              Encuéntrame en
            </p>
            <div className="flex items-center gap-2.5">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target={social.href.startsWith('mailto:') ? undefined : '_blank'}
                  rel={social.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                  aria-label={social.label}
                  title={social.label}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-500 shadow-sm transition-[transform,border-color,color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-95 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 ${social.hover}`}
                >
                  <span className={`${social.icon} text-lg`} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: compact form */}
        <div className="tilt-depth-preserve flex flex-col justify-center lg:col-span-7">
          <form onSubmit={handleSubmit} className="tilt-depth-preserve space-y-3.5" noValidate>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <Label htmlFor="from_name">
                  Nombre
                  <RequiredDot />
                </Label>
                <div className="group relative">
                  <span
                    className={`${iconClass} icon-[ph--user] top-1/2 -translate-y-1/2`}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    id="from_name"
                    name="from_name"
                    value={formData.from_name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Tu nombre"
                    aria-invalid={Boolean(touched.from_name && errors.from_name)}
                    className={fieldClass('from_name')}
                  />
                </div>
                <FieldError message={touched.from_name ? errors.from_name : undefined} />
              </div>

              <div>
                <Label htmlFor="from_email">
                  Email
                  <RequiredDot />
                </Label>
                <div className="group relative">
                  <span
                    className={`${iconClass} icon-[ph--envelope-simple] top-1/2 -translate-y-1/2`}
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    id="from_email"
                    name="from_email"
                    value={formData.from_email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="tu@email.com"
                    aria-invalid={Boolean(touched.from_email && errors.from_email)}
                    className={fieldClass('from_email')}
                  />
                </div>
                <FieldError message={touched.from_email ? errors.from_email : undefined} />
              </div>
            </div>

            <div>
              <Label htmlFor="subject">
                Asunto
                <RequiredDot />
              </Label>
              <div className="group relative">
                <span
                  className={`${iconClass} icon-[ph--tag] top-1/2 -translate-y-1/2`}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="¿En qué puedo ayudarte?"
                  aria-invalid={Boolean(touched.subject && errors.subject)}
                  className={fieldClass('subject')}
                />
              </div>
              <FieldError message={touched.subject ? errors.subject : undefined} />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-4">
                <Label htmlFor="message" className="mb-0">
                  Mensaje
                  <RequiredDot />
                </Label>
                <span
                  className={`text-[11px] tabular-nums ${
                    formData.message.length > MESSAGE_MAX
                      ? 'font-semibold text-red-500'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {formData.message.length}/{MESSAGE_MAX}
                </span>
              </div>
              <div className="group relative">
                <span
                  className={`${iconClass} icon-[ph--chat-text] top-3`}
                  aria-hidden="true"
                />
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  rows={4}
                  placeholder="Escribe tu mensaje aquí..."
                  aria-invalid={Boolean(touched.message && errors.message)}
                  className={fieldClass('message', 'resize-none')}
                />
              </div>
              <FieldError message={touched.message ? errors.message : undefined} />
            </div>

            <div className="tilt-depth-cta">
              <button
                type="submit"
                disabled={status === 'sending'}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/35 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-lg disabled:active:scale-100"
              >
                <span
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-full"
                  aria-hidden="true"
                />
                {status === 'sending' ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Enviando...
                  </>
                ) : (
                  <>
                    Enviar mensaje
                    <span
                      className="icon-[ph--paper-plane-tilt-fill] text-base transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </div>

            {status === 'success' && (
              <div
                role="status"
                className="fade-in-enter flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/85 p-3 text-xs text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                <span
                  className="icon-[ph--check-circle-fill] shrink-0 text-base text-emerald-500"
                  aria-hidden="true"
                />
                <p>
                  <span className="font-semibold">Mensaje enviado.</span> Te responderé lo antes
                  posible. ¡Gracias!
                </p>
              </div>
            )}

            {status === 'error' && (
              <div
                role="alert"
                className="fade-in-enter flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50/85 p-3 text-xs text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300"
              >
                <span
                  className="icon-[ph--warning-circle-fill] shrink-0 text-base text-red-500"
                  aria-hidden="true"
                />
                <p>
                  <span className="font-semibold">Error al enviar.</span> Intenta de nuevo o
                  contáctame por redes sociales.
                </p>
              </div>
            )}
          </form>
        </div>
      </div>
    </TiltCard>
  );
};

export default ContactForm;
