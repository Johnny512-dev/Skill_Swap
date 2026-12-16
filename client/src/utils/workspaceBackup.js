import { readCards } from './flashcards.js';
import { readResources } from './resources.js';
import { readTasks } from './studyPlanner.js';
const collections = {cards:readCards, resources:readResources, planner:readTasks};
const keyFor=(name,account)=>`skillswap:${name}:${account}`;
export const MAX_BACKUP_BYTES=4*1024*1024;
export function exportWorkspace(storage,account){
  const data={};for(const [name,read] of Object.entries(collections))data[name]=read(storage,keyFor(name,account));
  return {format:'skillswap-workspace',version:1,exportedAt:new Date().toISOString(),data};
}
export function parseWorkspace(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BACKUP_BYTES)throw new Error('Backup is too large.');
  const backup=JSON.parse(text);if(backup?.format!=='skillswap-workspace'||backup.version!==1||!backup.data)throw new Error('Unsupported SkillSwap backup.');
  const result={};for(const [name,read] of Object.entries(collections)){
    const rows=backup.data[name];if(!Array.isArray(rows))throw new Error(`Missing ${name} collection.`);
    const cleaned=read({getItem:()=>JSON.stringify(rows)},'');if(cleaned.length!==rows.length)throw new Error(`Invalid or duplicate entries in ${name}.`);result[name]=cleaned;
  }return result;
}
export function restoreWorkspace(storage,account,data){
  // Validate even when called outside the UI. Roll back writes if possible on quota failure.
  const checked=parseWorkspace(JSON.stringify({format:'skillswap-workspace',version:1,data}));
  const previous=Object.keys(collections).map(name=>[keyFor(name,account),storage.getItem(keyFor(name,account))]);
  try{for(const [name,rows] of Object.entries(checked))storage.setItem(keyFor(name,account),JSON.stringify(rows));}
  catch(error){let rollbackFailed=false;for(const [key,value] of previous){try{if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{rollbackFailed=true;}}throw new Error(rollbackFailed?'Restore failed and rollback was incomplete. Keep your backup.':'Restore failed; previous collections restored.');}
}
