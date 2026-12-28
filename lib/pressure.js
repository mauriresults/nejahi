// Per-instance load shedding. Vercel overwrites x-forwarded-for at ingress.
// Do not persist IP addresses, share private replies, or spend database calls on limits.
const buckets = new Map();
let minute = 0;
export function limit(request, group, allowance=45) {
  const now = Math.floor(Date.now()/60000);
  if (now!==minute) { buckets.clear(); minute=now; }
  const ip=(request.headers.get("x-forwarded-for")||"local").split(",")[0].trim().slice(0,64);
  const key=group+":"+ip;
  const n=(buckets.get(key)||0)+1;
  if(buckets.size>=8192 && n===1 || n>allowance) {
    return Response.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"private, no-store"}});
  }
  buckets.set(key,n);
  return null;
}
