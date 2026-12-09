// Compose the existing original starter examples via the same shared master/localisation model.
// No descriptor or review invented; partial content intentionally cannot clear production acceptance.
import {type Language,type Pair,type Level} from "./learning.ts";
import {compose,type Master,type Localisation} from "./production-model.ts";
type Input=Readonly<{keys:readonly string[];phrases:Readonly<Record<Language,readonly string[]>>;varieties:Readonly<Record<Language,string>>;level?:Level;version?:string;lessonId?:string}>;
export function starterMaster(target:Language,source:Input):Master {
 return {target,level:source.level??"Pre-A1",version:source.version??"starter-v1",variety:source.varieties[target],referenceRefs:[],items:source.keys.map((key,i)=>({id:key,lessonId:source.lessonId??"starter",section:"sociolinguistic",descriptorIds:[],targetExample:source.phrases[target][i],context:source.varieties[target],rightsRef:"original-draft-example; provenance review pending",tasks:[{id:key+":practice",stage:"practice",mode:"text",stimulus:source.phrases[target][i],criteria:"Exact example recall only"}]}))};
}
export function starterLocalisation(pair:Pair,source:Input):Localisation{
 return {pair,level:source.level??"Pre-A1",masterVersion:source.version??"starter-v1",version:source.version??"starter-v1",items:source.keys.map((key,i)=>({itemId:key,meaning:source.phrases[pair.instruction][i],explanation:"",contrastiveNote:"",accessibleAlternative:"",taskInstructions:[{taskId:key+":practice",text:"",feedback:""}]}))};
}
export function composeStarter(pair:Pair,source:Input){return compose(starterMaster(pair.target,source),starterLocalisation(pair,source));}
