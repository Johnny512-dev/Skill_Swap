import {useEffect,useState} from 'react';
import {Search,ArrowRight} from 'lucide-react';
import {useNavigate} from 'react-router-dom';
import Modal from './Modal';
export default function QuickNavigation({groups}) {
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(0);
  const navigate=useNavigate();
  const items=groups.flatMap(([group,entries])=>entries.map(([path,label,Icon])=>({group,path,label,Icon}))).filter(x=>`${x.label} ${x.group}`.toLowerCase().includes(query.trim().toLowerCase()));
  const openMenu=()=>{setQuery('');setActive(0);setOpen(true);};
  const go=path=>{setOpen(false);navigate(path?`/dashboard/${path}`:'/dashboard');};
  useEffect(()=>{function handler(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.repeat){e.preventDefault();setOpen(v=>!v);setQuery('');setActive(0);}}window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[]);
  function onKey(e){if(!items.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const next=(active+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;setActive(next);document.getElementById(`quick-result-${next}`)?.scrollIntoView({block:'nearest'});}else if(e.key==='Enter'){e.preventDefault();go(items[Math.min(active,items.length-1)].path);}}
  return <><button className="round-control quick-trigger" title="Quick navigation (Ctrl or Cmd + K)" aria-label="Quick navigation" onClick={openMenu}><Search size={18}/><span>Jump to…</span><kbd>⌘/Ctrl K</kbd></button><Modal isOpen={open} onClose={()=>setOpen(false)} title="Quick navigation" subtitle="Search or use the arrow keys and Enter" maxWidth="max-w-lg"><input data-initial-focus className="input-field" aria-label="Find a page" placeholder="Search pages…" value={query} onKeyDown={onKey} onChange={e=>{setQuery(e.target.value);setActive(0);}}/><div className="mt-3 max-h-[45vh] overflow-y-auto space-y-1">{items.map(({path,label,group,Icon},i)=><button id={`quick-result-${i}`} className={`quick-nav-item ${i===active?'is-highlighted':''}`} key={path} onClick={()=>go(path)}><Icon size={20}/><span className="flex-1 text-left"><strong className="block text-sm">{label}</strong><small className="text-slate-500">{group}</small></span><ArrowRight size={16}/></button>)}{!items.length&&<p className="p-4 text-sm text-slate-500">No matching pages.</p>}</div></Modal></>;
}
