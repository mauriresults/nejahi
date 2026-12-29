export default function Hero({ title, description, lang = "ar" }) {
  const place = lang === "fr" ? "en Mauritanie" : "في موريتانيا";
  const hasPlace = typeof title === "string" && title.endsWith(place);
  return <header className="identity-intro" dir={lang === "fr" ? "ltr" : "rtl"}>
    <div className="identity-intro-copy">
      <span className="identity-hero-rule" aria-hidden="true" />
      <h1>{hasPlace ? <>{title.slice(0, -place.length).trimEnd()} <span className="identity-hero-place">{place}</span></> : title}</h1>
      {description && <p>{description}</p>}
    </div>
  </header>;
}
