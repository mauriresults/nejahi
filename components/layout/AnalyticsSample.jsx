"use client";
import {useEffect,useState} from "react";
import {Analytics} from "@vercel/analytics/next";
import {hiddenOrBusy} from "../../lib/traffic.mjs";
export default function AnalyticsSample(){
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    if (location.pathname.startsWith("/admin") || location.search.includes("candidate=")) return;
    try {
      const key="mr-analytics-sample-v1";
      if (!sessionStorage.getItem(key)) sessionStorage.setItem(key,Math.random()<0.01?"yes":"no");
      if (sessionStorage.getItem(key)!=="yes") return;
      const timer=setTimeout(()=>{if(!hiddenOrBusy()) setEnabled(true)},5000);
      return ()=>clearTimeout(timer);
    } catch {}
  },[]);
  return enabled?<Analytics beforeSend={event=>event.url.includes("candidate=")||event.url.includes("/admin")?null:event}/>:null;
}
