// Estimate only. Pageviews are sampled, background activity and other projects
// are not measured. A fresh baseline cannot recover past usage.
import fs from "node:fs";
const path=".mr-budget.json", now=Date.now(), day=86400000;
const r=await fetch("https://mauri-results.vercel.app/api/bootstrap",{signal:AbortSignal.timeout(15000)});
const {count}=await r.json();
if(!r.ok || !Number.isSafeInteger(count) || count<0) throw Error("Invalid visitor counter");
let history=[];
if(fs.existsSync(path))history=JSON.parse(fs.readFileSync(path,"utf8"));
history=history.filter(([at,n])=>Number.isSafeInteger(at)&&at>=now-30*day&&at<now&&Number.isSafeInteger(n)&&n>=0&&n<=count).slice(-800);
history.push([now,count]);
fs.writeFileSync(path,JSON.stringify(history));
const baseline=history[0],recent=history.find(([at])=>at>=now-day);
const visits=count-baseline[1], daily=count-recent[1];
const factor=Number(process.env.REQUESTS_PER_VISIT||7);
if(!Number.isFinite(factor)||factor<1)throw Error("Check REQUESTS_PER_VISIT");
const estimate=visits*factor, given=process.env.CDN_REQUESTS_REMAINING;
const remaining=given?Number(given):Math.max(0,1000000-estimate);
if(!Number.isFinite(remaining)||remaining<0)throw Error("Invalid remaining allowance");
const expected=Number(process.env.EXPECTED_VISITS||0);
const warning=remaining<200000 || daily*factor>1000000/30 || expected*factor>remaining;
const report=[
  "### MauriResults traffic estimate",
  "Sampled counter since "+new Date(baseline[0]).toISOString()+" · "+visits+" additional views, "+daily+" within the last day.",
  "Scenario of "+factor+" requests/view · "+estimate+" modeled requests. "+(given?"Manual":"Estimated")+" headroom ≈ "+Math.floor(remaining/factor)+" visits.",
  "Check live Vercel Usage and Neon consumption before an announcement. Sampling stops in emergency mode. This is not provider telemetry.",
  warning?"⚠ Check quotas and prepare recovery before publishing.":"No threshold crossed in the observed sample."
].join("\n\n");
console.log(report);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,report+"\n");
if(warning && process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,"warn=true\n");
