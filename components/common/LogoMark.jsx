const DEFAULT_LOGO = "/brand-v2.svg";
export default function LogoMark({ className = "h-10 w-10", src = DEFAULT_LOGO }) {
  const legacy = !src || ["/logo.png", "/brand-logo.svg", DEFAULT_LOGO, "https://mauri-results.pages.dev/static/brand-v1.svg"].includes(src) || src.endsWith?.("/1793380000000-067405a4bea43c20dfc50156ed2d1120.png");
  return (
    <span className={`${className} brand-logo-frame grid shrink-0 place-items-center overflow-hidden`}>
      {legacy ? <svg className="brand-mark-vector" viewBox="0 0 72 72" role="img" aria-label="MauriResults"><rect width="72" height="72" rx="14" fill="#006b4f" stroke="none"/><g transform="translate(5 3) scale(.86)" stroke="none"><path fill="#fff" d="M12 47V17h7l11 14 11-14h7v30h-8V29L30 42 20 29v18z"/><path fill="#e6b94e" d="M48 17h5a11 11 0 0 1 0 22h-3l10 12H49L38 37v-6h15a3 3 0 1 0 0-6h-5z"/></g></svg> :
      <img className="h-full w-full object-contain" src={src} alt="MauriResults" width={128} height={128} decoding="async" onError={(event) => { const img = event.currentTarget; if (!img.dataset.fallbackApplied) { img.dataset.fallbackApplied = "true"; img.src = DEFAULT_LOGO; } }} />}
    </span>
  );
}
