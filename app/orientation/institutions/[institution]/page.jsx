import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {notFound} from "next/navigation";
import catalogue from "../../../../data/academic/index.json";
import InstitutionMark from "../../../../components/orientation/InstitutionMark";
import InstitutionProgrammes from "../../../../components/orientation/InstitutionProgrammes";
export const dynamic="force-static";
export const dynamicParams=false;
export function generateStaticParams(){return catalogue.institutions.map(i=>({institution:i.id}));}
export async function generateMetadata({params}){const {institution}=await params;const i=catalogue.institutions.find(x=>x.id===institution);return {title:i?.ar+" | التوجيه الجامعي"};}
export default async function Page({params}){
 const {institution}=await params;const i=catalogue.institutions.find(x=>x.id===institution);if(!i)notFound();
 return <main dir="rtl" className="academic-catalogue min-h-screen bg-[#f7faf8] pb-24 text-slate-950 dark:bg-[#06110b] dark:text-white"><div className="app-shell mx-auto grid max-w-5xl gap-4 py-4"><Link className="academic-back" href="/orientation"><ArrowRight aria-hidden="true"/>الجامعات والمعاهد</Link><header className="orientation-intro rounded-xl bg-mauri-green p-5 text-white"><div className="flex items-center gap-3"><InstitutionMark id={i.id} large/><div className="min-w-0"><h1 className="text-2xl font-black">{i.ar}</h1><p className="mt-2 text-sm" dir="auto">{i.fr} · {i.acronym}</p></div></div></header><InstitutionProgrammes institution={i} programmes={catalogue.programmes.filter(p=>p.institution===institution)}/></div></main>
}
