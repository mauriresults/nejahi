// Only remap a byte-identical, already published asset. New chunks stay local.
// No changes to RSC, server bundles, admin, public path or navigation.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,existsSync} from "node:fs";
const html=".next/server/app/index.html",map="cloudflare-pages/static-map.json";
if(existsSync(map)&&existsSync(html)&&process.env.MAURI_LOCAL_ASSETS!=="1") {
 const verified=JSON.parse(readFileSync(map,"utf8"));
 let count=0;
 const styles=new Set();
 let page=readFileSync(html,"utf8").replace(/(src|href)="(\/_next\/static\/[a-zA-Z0-9_./-]+\.(?:css|js))"/g,(attr,key,path)=>{
    if(!verified[path])return attr;
    const hash=createHash("sha384").update(readFileSync(path.replace("/_next/",".next/"))).digest("base64");
    if(verified[path]!==hash)return attr;
    count++;
    if(path.endsWith(".css")) styles.add(path);
    const chunk=key==="src" && readFileSync(path.replace("/_next/",".next/"),"utf8").slice(0,150).match(/\.push\(\[\[(\d+)\]/);
    const marker=chunk?'data-webpack="_N_E:chunk-'+chunk[1]+'" ':"";
    return marker+key+'="https://mauri-results.pages.dev'+path+'" crossorigin="anonymous" integrity="sha384-'+hash+'"';
 });
 // React's inline Flight style hints must resolve to the same URL on hydration.
 for (const path of styles) page=page.replaceAll(String.raw`\"${path}\"`,String.raw`\"https://mauri-results.pages.dev${path}\"`);
 // Inline only the small, deployment-specific runtime. Never inline user data.
 const runtime=page.match(/<script src="(\/_next\/static\/chunks\/webpack-[a-f0-9]+\.js)" id="_R_" async=""><\/script>/);
 if(runtime){
   const js=readFileSync(runtime[1].replace("/_next/",".next/"),"utf8");
   if(js.length<16384&&!/<\/script/i.test(js)){
     page=page.replace(runtime[0],()=>'<script id="_R_">'+js+'</script>')
       .replace(/<link [^>]*href="\/_next\/static\/chunks\/webpack-[a-f0-9]+\.js"[^>]*>/g,"");
   }
 }
 if(count) {
   const fallback=`<script>document.addEventListener('error',function(e){var a=e.target;if(!a||!a.matches)return;if(a.matches('img')&&a.src.indexOf('https://mauri-results.pages.dev/static/')===0){a.src='/brand-logo.svg';return}if(!a.matches('script[integrity],link[integrity]'))return;var k=a.tagName==='SCRIPT'?'src':'href',url=new URL(a[k]);if(url.origin!=='https://mauri-results.pages.dev'||!url.pathname.startsWith('/_next/static/'))return;var b=document.createElement(a.localName);for(var i=0;i<a.attributes.length;i++){var attr=a.attributes[i];if(attr.name!==k)b.setAttribute(attr.name,attr.value)}b[k]=url.pathname;if(k==='href')a.after(b);else{e.stopImmediatePropagation();b.onload=a.onload;b.onerror=a.onerror;a.replaceWith(b)}},true)</script>`;
   writeFileSync(html,page.replace("<head>","<head>"+fallback));
 }
 console.log("Verified static references on home:",count);
}
