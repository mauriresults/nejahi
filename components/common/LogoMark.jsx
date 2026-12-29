const DEFAULT_LOGO = "/brand-v3.svg";
export function isLegacyBrand(src) {
  return !src || /^\/(?:logo\.png|brand-logo\.svg|brand-v[123]\.svg)(?:\?.*)?$/.test(src) ||
    src === "https://mauri-results.pages.dev/static/brand-v1.svg" ||
    src.endsWith?.("/1793380000000-067405a4bea43c20dfc50156ed2d1120.png");
}
export default function LogoMark({ className = "h-10 w-10", src = DEFAULT_LOGO }) {
  return (
    <span className={`${className} brand-logo-frame grid shrink-0 place-items-center overflow-hidden`}>
      {isLegacyBrand(src) ? <svg className="brand-mark-vector" viewBox="0 0 96 96" role="img" aria-label="MauriResults">
        <rect width="96" height="96" rx="18" fill="#fff" stroke="none"/>
        <g stroke="none">
          <path fill="#07533a" d="M14 24a2 2 0 0 1 2-2h5c1.4 0 2.1.5 3.1 1.6L42 42l18-18.5c1-1 2-1.5 3.4-1.5H71L42 57 24 39v23l-10 4z"/>
          <path fill="#D3A329" d="M74 22h2c9.8 0 16 6.2 16 15.2 0 7.5-4.8 12.1-10.8 14.5l-5.4-7.4c4.8-1.5 7-3.6 7-7.3 0-4-3.3-6.8-7.6-6.8H68z" transform="translate(-4 0)"/>
          <path fill="#07533a" d="M55 46l9-7v28l-9-1zM66 43h8l17 23c.7 1 .2 1.7-1 1.7H79z" transform="translate(-1 0)"/>
          <path fill="#07533a" d="M14 68l4-2v10l-4 3zM20 64l5-2v11l-5 3zM27 59l7-3v14l-7 2zM14 80c19-14 43-18 66-7-25-7-45-5-66 7z"/>
        </g>
      </svg> : <img className="h-full w-full object-contain" src={src} alt="MauriResults" width={96} height={96} decoding="async" onError={(event) => { const img = event.currentTarget; if (!img.dataset.fallbackApplied) { img.dataset.fallbackApplied = "true"; img.src = DEFAULT_LOGO; } }} />}
    </span>
  );
}
