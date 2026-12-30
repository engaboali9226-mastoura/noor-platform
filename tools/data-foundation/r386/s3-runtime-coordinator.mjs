// R386 application evaluation over the isolated or session-fenced SQL adapter.
import {randomUUID} from "node:crypto";
import {evaluateR386PersonalFoundationCandidate,evaluateR386InitializationCandidate} from "../../../apps/noor-personal/dist/index.js";
import {executeReceiptCandidate,commandFingerprints,checkReceipt} from "./receipt-bridge.mjs";
import {createPersistentSaveAdapter} from "./s3-persistent-adapter.mjs";
import {canonicalJson} from "./shadow-transition.mjs";
const readOnly=scope=>Object.freeze({snapshot:scope.snapshot,locations:scope.locations,prayerPolicies:scope.prayerPolicies,transaction:{async runInTransaction(){throw Error("R386_READ_SCOPE_WRITE");}}});

export function createR386RuntimeSaveCandidate({database,keys,activeKeyId,clock,sqlCommit=null,syntheticOnly=false,todayProof=false}){
 // The historic CI-only coordinator must opt into syntheticOnly explicitly.
 // A future live HTTP injection without a same-transaction, NOBYPASSRLS
 // PostgreSQL commit adapter fails during composition, not after a user write.
 if(syntheticOnly ? sqlCommit!==null : !sqlCommit||typeof sqlCommit.commit!=="function"||typeof sqlCommit.lookup!=="function"||typeof sqlCommit.load!=="function")
  throw Error("R386_G1_LIVE_COMMIT_FENCE_REQUIRED");
 if(todayProof && (syntheticOnly || typeof sqlCommit.loadToday!=="function" || typeof sqlCommit.confirmToday!=="function"))
  throw Error("R386_G1_TODAY_PROOF_ADAPTER_REQUIRED");
 const scopedDatabase=(trustedNoorSessionId,ownerId)=>{
  if(!syntheticOnly && (typeof trustedNoorSessionId!=="string"||!trustedNoorSessionId))
   throw Error("R386_G1_MISSING_TRUSTED_SESSION");
  return syntheticOnly?database:Object.freeze({
   lookup:(lookupOwner,lookupRequest)=>{
    if(lookupOwner!==ownerId)throw Error("R386_G1_OWNER_CONTEXT_CHANGED");
    return sqlCommit.lookup({
     trustedNoorSessionId,serverResolvedOwnerId:ownerId,requestId:lookupRequest,
    });
   },
   load:lookupOwner=>{
    if(lookupOwner!==ownerId)throw Error("R386_G1_OWNER_CONTEXT_CHANGED");
    return sqlCommit.load({
     trustedNoorSessionId,serverResolvedOwnerId:ownerId,
    });
   },
   ...(todayProof?{
    loadToday:()=>sqlCommit.loadToday({trustedNoorSessionId,serverResolvedOwnerId:ownerId}),
    confirmToday:proof=>sqlCommit.confirmToday({trustedNoorSessionId,serverResolvedOwnerId:ownerId},proof),
   }:{}),
   commit:args=>{
    if(args.owner!==ownerId)throw Error("R386_G1_OWNER_CONTEXT_CHANGED");
    return sqlCommit.commit({
     trustedNoorSessionId,serverResolvedOwnerId:ownerId,
     requestId:args.requestId,expectedExists:args.existed,
     expectedRevision:args.expectedRevision,before:args.before,after:args.after,
     keyId:args.keyId,digest:args.digest,fingerprints:args.fingerprints,
     deleteRefs:args.deleteRefs,
    });
   },
  });
 };
 const execute=async({trustedNoorSessionId,ownerId,requestId,command,deletedDefinitionId=null,evaluate,projectCommitted})=>{
  const sessionDatabase=scopedDatabase(trustedNoorSessionId,ownerId);
  const result=await executeReceiptCandidate({owner:ownerId,requestId,command,keys,activeKeyId,evaluate,projectCommitted,
   adapter:createPersistentSaveAdapter({database:sessionDatabase,deletedDefinitionId})});
  return result.projection===undefined?{status:result.status}:{status:200,body:result.projection};
 };
 return Object.freeze({
  run(input){
   let evaluatedScope;
   const evaluate=state=>evaluateR386PersonalFoundationCandidate(input.ownerId,state,async scope=>{
    await input.evaluate(scope);
    if(input.projectCommitted)evaluatedScope=readOnly(scope);
   });
   return execute({...input,evaluate,
    projectCommitted:input.projectCommitted?()=>input.projectCommitted(evaluatedScope):undefined});
  },
  async inspectReceipt({trustedNoorSessionId,ownerId,requestId,command}){
   try{
    const {fingerprints}=commandFingerprints({owner:ownerId,requestId,command,keys,activeKeyId});
    const prior=await scopedDatabase(trustedNoorSessionId,ownerId).lookup(ownerId,requestId);
    if(prior===null)return {status:503};
    checkReceipt(prior,fingerprints);
    return {status:204};
   }catch{return {status:503};}
  },
  openRead({trustedNoorSessionId,ownerId}){
   return openR386CandidateReadScope(scopedDatabase(trustedNoorSessionId,ownerId),ownerId);
  },
  async reconcile({trustedNoorSessionId,ownerId,instant,evaluate}){
   const sessionDatabase=scopedDatabase(trustedNoorSessionId,ownerId);
   // A Today read may materialize state. Compute on an authorized private clone
   // first; commit changes through the same receipt transaction, then rebuild
   // the projection from a confirmed fresh source, never from a stored receipt.
   if(typeof instant!=="string"||!Number.isFinite(Date.parse(instant)))throw Error("R386_TODAY_INSTANT");
   const slot=new Date(instant).toISOString().slice(0,16).replace(/[-:T]/g,"");
   const inspect=async state=>{
    let value,scope;
    const next=await evaluateR386PersonalFoundationCandidate(ownerId,state,async operation=>{
     value=await evaluate(operation);scope=readOnly(operation);
    });
    return {value,scope,next};
   };
   for(let attempt=0;attempt<3;attempt++){
    const loaded=todayProof?await sessionDatabase.loadToday():null;
    const observed=loaded?.snapshot??await sessionDatabase.load(ownerId);
    const inspected=await inspect(observed.state);
    if(canonicalJson(inspected.next)===canonicalJson(observed.state)){
     const confirmation=loaded?await sessionDatabase.confirmToday(loaded.proof):null;
     if(confirmation?.matched)return {status:200,value:inspected.value,scope:inspected.scope};
     const confirmed=confirmation?.snapshot??await sessionDatabase.load(ownerId);
     if(confirmed.revision===observed.revision&&confirmed.existed===observed.existed&&canonicalJson(confirmed.state)===canonicalJson(observed.state))
      return {status:200,value:inspected.value,scope:inspected.scope};
     continue;
    }
    const result=await execute({trustedNoorSessionId,ownerId,requestId:"today-"+slot+"-r"+observed.revision,
     command:{type:"ensure-today-r386",slot,observedRevision:observed.revision},
     evaluate:async state=>(await inspect(state)).next});
    if(result.status!==204)return result;
   }
   return {status:503};
  },
  initialize({trustedNoorSessionId,ownerId,requestId,city,calculationMethod}){
   return execute({trustedNoorSessionId,ownerId,requestId,command:{type:"initialize-personal-profile-r321",city,calculationMethod},
    evaluate:state=>{
     const candidate=evaluateR386InitializationCandidate(ownerId,state,city,calculationMethod,clock.now(),
      "location-revision:r321:"+randomUUID(),"prayer-policy:r321:"+randomUUID());
     if(candidate===null)throw Error("R386_INITIALIZATION_ALREADY_CONFIGURED");
     return candidate;
    }});
  },
 });
}

// Read the old authoritative source after ACK. Fail if a caller tries to use
// this read scope to write outside the candidate transaction.
export async function openR386CandidateReadScope(database,ownerId){
 const {state}=await database.load(ownerId);
 let read;
 await evaluateR386PersonalFoundationCandidate(ownerId,state,async scope=>{
  read=readOnly(scope);
 });
 return read;
}
