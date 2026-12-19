export function createCourseBrand({name="DomisLink",primary="#142b49",accent="#16766c",background="#ffffff",foreground="#142b49"}={}){
 if(typeof name!=="string"||!name.trim()||name.length>80)throw Error("Invalid brand name");
 const colors={primary,accent,background,foreground};for(const value of Object.values(colors))if(typeof value!=="string"||!/^#[0-9a-f]{6}$/i.test(value))throw Error("Invalid brand color");
 const luminance=color=>{const rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;};
 const a=luminance(background),b=luminance(foreground);if((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)<4.5)throw Error("Insufficient text contrast");
 return {schemaVersion:1,name:name.trim(),colors,css:":root{"+Object.entries(colors).map(([k,v])=>"--domislink-"+k+":"+v).join(";")+"}body{background:var(--domislink-background);color:var(--domislink-foreground)}"};
}
