"use client";
import { useNavigationState } from "../../hooks/useNavigationState";
import { useEffect, useState } from "react";
import { Compass, MoreHorizontal, X, BookOpen, Calculator, Award } from "lucide-react";
import { ChartIcon, HomeIcon, SearchIcon } from "../common/icons";

export default function BottomNav({ activeView, onNavigate, text = {}, lang, section }) {
  const fr = lang === "fr" || text.home === "Accueil";
  const [moreOpen, setMoreOpen] = useNavigationState("bottomMore", false);
  const [quickSearchActive, setQuickSearchActive] = useState(false);
  const primary = [
    { key:"home", label:fr?"Accueil":"الرئيسية", icon:<HomeIcon/>, href:"/", view:"home" },
    { key:"search", label:fr?"Recherche":"البحث", icon:<SearchIcon/>, href:"/#quick-search", view:"search" },
    { key:"orientation", label:fr?"Orientation":"التوجيه", icon:<Compass/>, href:"/orientation" },
    { key:"analytics", label:fr?"Stats":"الإحصائيات", icon:<ChartIcon/>, href:"/#analytics", view:"analytics" },
    { key:"more", label:fr?"Plus":"المزيد", icon:<MoreHorizontal/> },
  ];
  const secondary = [
    { key:"lessons", label:fr?"Cours et sujets":"الدروس والمواضيع", icon:<BookOpen/>, href:"/lessons" },
    { key:"toppers", label:fr?"Lauréats":"الأوائل", icon:<Award/>, href:"/#toppers", view:"toppers" },
    { key:"calculator", label:fr?"Calculateur":"حاسبة المعدل", icon:<Calculator/>, href:"/calculator" },
  ];
  useEffect(() => {
    document.body.classList.add("has-expanded-bottom-nav");
    return () => document.body.classList.remove("has-expanded-bottom-nav");
  }, []);
  useEffect(() => {
    const close = e => { if(e.key === "Escape" && moreOpen) setMoreOpen(false, { back: true }); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [moreOpen, setMoreOpen]);
  useEffect(() => {
    const sync = () => setQuickSearchActive(window.location.pathname === "/" && window.location.hash === "#quick-search");
    sync();
    window.addEventListener("mauriresults:routechange", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("mauriresults:routechange", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  function activate(item) {
    if (item.key === "more") { setMoreOpen(!moreOpen, { back: moreOpen }); return; }
    const go = () => {
      if (item.view && onNavigate) onNavigate(item.view);
      else window.location.href = item.href;
    };
    if (moreOpen) {
      setMoreOpen(false, { replace: true });
    }
    go();
  }
  function isActive(item) {
    if(item.key === "more") return secondary.some(i => i.key === (section || activeView));
    if(item.key === "search") return ["exam","year","result"].includes(activeView) || (activeView === "home" && quickSearchActive);
    if(item.key === "home" && quickSearchActive && activeView === "home") return false;
    return item.key === (section || activeView);
  }
  return <>
    {moreOpen && <button type="button" className="identity-nav-overlay" aria-label={fr?"Fermer le menu":"إغلاق القائمة"} onClick={()=>setMoreOpen(false, { back: true })}/>}
    <nav className="mobile-bottom-nav identity-bottom-nav md:hidden" aria-label={fr?"Navigation principale":"التنقل الرئيسي"}>
      {moreOpen && <section className="identity-more">
        <div className="identity-more-heading"><strong>{fr?"Autres services":"خدمات أخرى"}</strong><button type="button" onClick={()=>setMoreOpen(false, { back: true })} aria-label={fr?"Fermer":"إغلاق"}><X/></button></div>
        {secondary.map(item=><button type="button" key={item.key} className="mr-tinted" data-tone={{lessons:"blue",toppers:"gold",calculator:"plum"}[item.key]} onClick={()=>activate(item)}><span>{item.icon}</span>{item.label}</button>)}
      </section>}
      <div className="identity-nav-track">
        {primary.map(item=><button type="button" key={item.key} onClick={()=>activate(item)} aria-current={isActive(item) ? "page" : undefined} aria-expanded={item.key==="more"?moreOpen:undefined} data-control-key={item.key} data-haptic><span className="identity-tab-icon">{item.icon}</span><span data-control-label>{item.label}</span></button>)}
      </div>
    </nav>
  </>;
}
