import assert from 'node:assert/strict';
import test from 'node:test';
import {inspectR386CommandReceipt} from '../src/noor-personal-today-client.js';
const intent = Object.freeze({requestId:'client-12345678-1234-4234-8234-123456789abc',body:JSON.stringify({type:'set-execution-completed',executionId:'e1',completed:true}),requiresAtomic:true});
test('N2 receipt transport uses original bytes, same-origin credentials and distinct endpoint',async()=>{
 let count=0;
 const fake:typeof fetch=async(input,init)=>{
  count++;
  assert.equal(input,'/api/noor/personal/command-receipt');
  assert.equal(init?.method,'POST');assert.equal(init?.credentials,'same-origin');assert.equal(init?.cache,'no-store');
  assert.equal(init?.body,intent.body);
  const headers=new Headers(init?.headers);assert.equal(headers.get('X-Noor-Request-Id'),intent.requestId);
  assert.equal(headers.get('X-Noor-Require-Atomic-Save'),'r386');
  return new Response(null,{status:204,headers:{'X-Noor-Receipt-Check':'r386'}});
 };
 assert.equal(await inspectR386CommandReceipt(intent,fake),'acknowledged');assert.equal(count,1);
});
test('N2 no receipt marker, absence, rejection and transport loss never confirm a write',async()=>{
 for(const [status,result] of [[204,'unconfirmed'],[503,'unconfirmed'],[401,'session-required'],[403,'forbidden']] as const){
  let count=0;const fake:typeof fetch=async()=>{count++;return new Response(null,{status});};
  assert.equal(await inspectR386CommandReceipt(intent,fake),result);assert.equal(count,1);
 }
 const lost:typeof fetch=async()=>{throw Error('synthetic connection loss');};
 assert.equal(await inspectR386CommandReceipt(intent,lost),'unconfirmed');
 let called=false;const fake:typeof fetch=async()=>{called=true;return new Response(null,{status:204});};
 assert.equal(await inspectR386CommandReceipt({...intent,requiresAtomic:false},fake),'unconfirmed');assert.equal(called,false);
});
