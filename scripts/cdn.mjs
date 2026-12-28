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
    return key+'="https://mauri-results.pages.dev'+path+'" crossorigin="anonymous" integrity="sha384-'+hash+'"';
 });
 // React's inline Flight style hints must resolve to the same URL on hydration.
 for (const path of styles) page=page.replaceAll(String.raw`\"${path}\"`,String.raw`\"https://mauri-results.pages.dev${path}\"`);
 if(count) {
   const fallback=`<script>document.addEventListener('error',function(e){var a=e.target;if(!a||!a.matches)return;if(a.matches('img')&&a.src.indexOf('https://mauri-results.pages.dev/static/')===0){a.src='/brand-logo.svg';return}if(!a.matches('script[integrity],link[integrity]'))return;var k=a.tagName==='SCRIPT'?'src':'href',url=new URL(a[k]);if(url.origin!=='https://mauri-results.pages.dev'||!url.pathname.startsWith('/_next/static/'))return;var b=document.createElement(a.localName);for(var i=0;i<a.attributes.length;i++){var attr=a.attributes[i];if(attr.name!==k)b.setAttribute(attr.name,attr.value)}b[k]=url.pathname;if(k==='href')a.after(b);else a.replaceWith(b)},true)</script>`;
   writeFileSync(html,page.replace("<head>","<head>"+fallback));
 }
 console.log("Verified static references on home:",count);
}
