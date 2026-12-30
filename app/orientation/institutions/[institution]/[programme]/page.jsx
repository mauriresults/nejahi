import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {notFound} from "next/navigation";
import catalogue from "../../../../../data/academic/index.json";
import {loadAcademicInstitution} from "../../../../../lib/academicServer.mjs";
import {institutionHref,programmeContext} from "../../../../../lib/academicDirectory.mjs";
import AcademicProgrammeDetail from "../../../../../components/orientation/AcademicProgrammeDetail";
export const dynamic="force-static";
export const dynamicParams=false;
export function generateStaticParams(){return catalogue.programmes.map(p=>({institution:p.institution,programme:p.id}));}
export async function generateMetadata({params}){const {institution,programme}=await params;const p=catalogue.programmes.find(x=>x.institution===institution&&x.id===programme);return {title:p?.ar+" | التوجيه الجامعي"};}
export default async function Page({params}){const {institution,programme}=await params;const data=loadAcademicInstitution(institution);const record=data?.programmes.find(p=>p.id===programme);if(!record)notFound();
return <main dir="rtl" className="academic-catalogue min-h-screen bg-[#f7faf8] pb-24 text-slate-950 dark:bg-[#06110b] dark:text-white"><div className="app-shell mx-auto grid max-w-5xl gap-4 py-4"><Link className="academic-back" href={institutionHref(institution)}><ArrowRight aria-hidden="true"/>{data.institution.ar}</Link><h1 className="sr-only">{record.ar}</h1><AcademicProgrammeDetail record={record} institution={data.institution} programmes={programmeContext(record,data.programmes)}/></div></main>}
