export default function Hero({ title, description, lang = "ar" }) {
  return <header className="identity-intro" dir={lang === "fr" ? "ltr" : "rtl"}>
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </header>;
}
