// Fairness check for runAssignmentAlgorithm using made-up delegates only.
// Save as scripts/fairness-check.ts in SICMUN_Registration, then run: npx tsx scripts/fairness-check.ts
import { runAssignmentAlgorithm as run } from "../src/lib/assignments/algorithm";
let s=7; const r=()=>((s=(s*1103515245+12345)%2147483648)/2147483648);
const got:Record<string,number[]>={early:[0,0],late:[0,0]};
for(let t=0;t<300;t++){
 const committees=[..."ABCDEF"].map((c)=>({id:c,name:c,capacity:15,chairName:null,countries:[]}));
 const pop=[.35,.25,.15,.1,.1,.05];
 const pick=()=>{let u=r(),i=0;while(u>pop[i]&&i<5){u-=pop[i];i++}return "ABCDEF"[i]};
 const delegates:any[]=[];
 for(let i=0;i<80;i++){const p:string[]=[];while(p.length<3){const c=pick();if(!p.includes(c))p.push(c)}
  delegates.push({id:"d"+i,firstName:"F",lastName:String.fromCharCode(65+Math.floor(i/80*26))+String(i).padStart(3,"0"),email:"",schoolId:"s"+Math.floor(r()*8),schoolName:null,experienceLevel:["beginner","intermediate","advanced"][Math.floor(r()*3)],preferences:p.map((c,k)=>({committeeId:c,rank:k+1})),assignedCommitteeId:null,assignedCountryId:null,isManualOverride:false})}
 const res=run({conference:"x" as any,committees,delegates,schoolHeldCountryIds:[]});
 for(const x of res){const d=delegates.find(d=>d.id===x.delegateId);const k=d.lastName<"N"?"early":"late";got[k][1]++;if(d.preferences[0].committeeId===x.committeeId)got[k][0]++}
}
for(const k in got)console.log(k,(got[k][0]/got[k][1]*100).toFixed(1)+"% got first choice");
