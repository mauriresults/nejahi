"use client";
import {useState} from "react";
import {Building2} from "lucide-react";
import {academicMark} from "../../lib/academicMarks.mjs";

export default function InstitutionMark({id,large=false}){
  const mark=academicMark(id);
  const [failed,setFailed]=useState(null);
  const show=mark&&failed!==mark.src;
  return <span className={"academic-institution-icon"+(large?" academic-institution-icon-large":"")+(show?" academic-institution-mark":"")}
    title={show&&mark.parentName?"شعار "+mark.parentName:undefined}>
    {show?<img src={mark.src} alt={mark.parentName?"شعار "+mark.parentName:""} width={large?84:64} height={large?84:64} loading={large?"eager":"lazy"} decoding="async" onError={()=>setFailed(mark.src)}/>:<Building2 aria-hidden="true" size={large?32:23}/>}
  </span>;
}
