// DPAS: deterministic manifest generation; no network or deployment side effects.
export function createManifest({origin,id="/",name,shortName=name,startUrl="/",scope="/",icons,themeColor="#ffffff",backgroundColor="#ffffff"}={}) {
  const base=new URL(origin);
  if(base.protocol!=="https:" || base.origin!==origin) throw new Error("Expected HTTPS origin");
  function path(value) {
    if(typeof value!=="string" || !value.startsWith("/") || value.startsWith("//")) throw new Error("Expected root-relative path");
    const url=new URL(value,base);
    if(url.origin!==base.origin || url.hash || url.search) throw new Error("Invalid same-origin path");
    return url.pathname;
  }
  const s=path(scope), start=path(startUrl), identity=path(id);
  if(!s.endsWith("/") || !start.startsWith(s)) throw new Error("Start URL must be within directory scope");
  if(typeof name!=="string" || !name.trim() || typeof shortName!=="string" || !shortName.trim()) throw new Error("Name required");
  if(!Array.isArray(icons)) throw new Error("Icons required");
  const normalized=icons.map(icon=>({src:path(icon.src),sizes:icon.sizes,type:"image/png",purpose:icon.purpose??"any"}));
  for(const size of ["192x192","512x512"]) if(!normalized.some(i=>i.sizes===size && i.purpose.split(" ").includes("any"))) throw new Error("Missing standard icon "+size);
  for(const color of [themeColor,backgroundColor]) if(!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Expected hex color");
  return {id:identity,name,short_name:shortName,start_url:start,scope:s,display:"standalone",theme_color:themeColor,background_color:backgroundColor,icons:normalized};
}
