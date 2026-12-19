const pathways=Object.freeze({
 "high-school":Object.freeze({repository:"amaechiu-del/domislink-high-school",authorities:Object.freeze(["NERDC","WAEC","NECO","JAMB","NABTEB","CAMBRIDGE","EDEXCEL"]),levels:Object.freeze(["JSS1","JSS2","JSS3","SSS1","SSS2","SSS3","regional"])}),
 "aviation-academy":Object.freeze({repository:"amaechiu-del/domislink-aviation-academy",authorities:Object.freeze(["NCAA-NG","FAA","EASA","CAA-UK","ICAO","SACAA"]),levels:Object.freeze(["PPL","CPL","ATPL","ATC","FI","dispatcher","type-rating"])})
});
export function createAcademyPathway({academy,authority,level,subject,country}){
 if(!Object.hasOwn(pathways,academy))throw Error("Unknown academy");
 const p=pathways[academy];
 if(!p.authorities.includes(authority)||!p.levels.includes(level)||typeof subject!=="string"||!subject.trim()||subject.length>200||!/^[A-Z]{2}$/.test(country))throw Error("Invalid pathway");
 return {schemaVersion:1,academy,repository:p.repository,authority,level,subject,country,officialRequirements:null,authorityVerified:false,classification:"original-practice",reviewStatus:"pending",publicationAllowed:false};
}
