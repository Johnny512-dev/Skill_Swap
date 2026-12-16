export function rankTasks(tasks, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const score = t => {
    const due = t.due ? new Date(`${t.due}T00:00:00`) : null;
    const days = due && Number.isFinite(+due) ? Math.round((due-today)/86400000) : Infinity;
    return (t.priority === 'high' ? 30 : t.priority === 'normal' ? 15 : 0) + (days <= 0 ? 100 : days <= 2 ? 45 : days <= 7 ? 20 : 0);
  };
  return [...tasks].sort((a,b)=>Number(a.done)-Number(b.done)||score(b)-score(a)||String(a.due||'9999').localeCompare(String(b.due||'9999'))||String(a.id).localeCompare(String(b.id)));
}
export function remainingSeconds(deadline, now = Date.now()) { return Math.max(0, Math.ceil((deadline-now)/1000)); }
export function readTasks(storage, key) {
  try { const raw=JSON.parse(storage.getItem(key)||'[]'); if(!Array.isArray(raw))return []; const seen=new Set();return raw.filter(t=>{if(!t||typeof t.id!=='string'||!t.id||seen.has(t.id)||typeof t.title!=='string'||!t.title.trim()||t.title.length>160||typeof t.done!=='boolean'||(t.priority!=null&&!['low','normal','high'].includes(t.priority))||(t.due!=null&&t.due!==''&&(typeof t.due!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(t.due)||!Number.isFinite(Date.parse(t.due))||new Date(t.due).toISOString().slice(0,10)!==t.due)))return false;seen.add(t.id);return true;}).slice(0,200); } catch {return [];}
}
