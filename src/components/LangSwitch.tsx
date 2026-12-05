import { useLang, type Lang } from '../i18n';

// Segmented EN | ID switch with a sliding thumb.
export default function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLang();
  const opts: { v: Lang; label: string; aria: string }[] = [
    { v: 'en', label: 'EN', aria: 'English' },
    { v: 'id', label: 'ID', aria: 'Bahasa Indonesia' },
  ];
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label="Language / Bahasa" data-lang={lang}>
      <span className="lang-thumb" aria-hidden />
      {opts.map(o => (
        <button
          key={o.v}
          type="button"
          className={lang === o.v ? 'on' : ''}
          aria-pressed={lang === o.v}
          aria-label={o.aria}
          onClick={() => setLang(o.v)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
