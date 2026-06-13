import { useState } from 'react';
import { Hash, Plus, Trash2, Search, Download, Sparkles, Loader } from 'lucide-react';
import { format } from 'date-fns';
import { ai } from './utils/ai';

interface Note { id:string; title:string; content:string; tags:string[]; createdAt:number; updatedAt:number; }
const SAVE='mv_notes_v1';
const loadN=():Note[]=>{try{return JSON.parse(localStorage.getItem(SAVE)||'[]')}catch{return[]}};

// Simple markdown renderer
const renderMD=(text:string):string=>{
  return text
    .replace(/^### (.+)$/gm,'<h3 style="font-size:15px;font-weight:700;color:#e2e8f0;margin:12px 0 4px">$1</h3>')
    .replace(/^## (.+)$/gm,'<h2 style="font-size:17px;font-weight:700;color:#e2e8f0;margin:14px 0 6px">$1</h2>')
    .replace(/^# (.+)$/gm,'<h1 style="font-size:20px;font-weight:700;color:#e2e8f0;margin:16px 0 8px">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g,'<strong style="color:white;font-weight:700">$1</strong>')
    .replace(/\*(.+?)\*/g,'<em style="color:#c4b5fd">$1</em>')
    .replace(/`(.+?)`/g,'<code style="background:#1e1b4b;color:#a5b4fc;padding:1px 5px;border-radius:4px;font-family:monospace;font-size:13px">$1</code>')
    .replace(/^- (.+)$/gm,'<li style="margin-left:16px;margin-bottom:3px;color:#c4b5fd">$1</li>')
    .replace(/^> (.+)$/gm,'<blockquote style="border-left:3px solid #a855f7;padding-left:12px;color:#9ca3af;margin:8px 0">$1</blockquote>')
    .replace(/\n/g,'<br/>');
};

export default function App() {
  const [notes,   setNotes]   = useState<Note[]>(loadN);
  const [view,    setView]    = useState<'list'|'edit'|'preview'>('list');
  const [current, setCurrent] = useState<Note|null>(null);
  const [search,  setSearch]  = useState('');
  const [aiLoad,  setAiL]     = useState('');
  const [aiResult,setAiR]     = useState('');

  const save = (items:Note[]) => { setNotes(items); localStorage.setItem(SAVE,JSON.stringify(items)); };
  const filtered = notes.filter(n => !search ||
    n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.content.toLowerCase().includes(search.toLowerCase()));

  const runAI = async (type:string) => {
    if (!current?.content.trim() || aiLoad) return;
    setAiL(type); setAiR('');
    try {
      let result = '';
      if (type==='improve')  result = await ai('Improve this markdown text: ' + current.content.slice(0,600), 'Improve markdown writing quality. Preserve markdown formatting. Return only the improved text.');
      if (type==='summarize') result = await ai('Summarize in 3 bullet points: ' + current.content.slice(0,600), 'Summarize as 3 markdown bullet points starting with -. Return only the bullets.');
      if (type==='expand')   result = await ai('Expand this with more detail: ' + current.content.slice(0,400), 'Expand the content with more detail in markdown format. Return only the expanded text.');
      setAiR(result);
    } finally { setAiL(''); }
  };

  const exportNote = (note:Note) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([note.content], {type:'text/markdown'}));
    a.download = (note.title||'note').replace(/\s+/g,'-').toLowerCase() + '.md';
    a.click();
  };

  if (view==='preview' && current) return (
    <div style={{minHeight:'100vh',background:'#080810',display:'flex',flexDirection:'column'}}>
      <div style={{padding:'14px 20px',borderBottom:'1px solid #1e1b4b',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <button onClick={()=>setView('edit')} style={{color:'#a5b4fc',background:'none',border:'none',cursor:'pointer',fontSize:'14px',fontFamily:'Inter'}}>← Edit</button>
        <span style={{color:'white',fontSize:'14px',fontWeight:'600'}}>Preview</span>
        <button onClick={()=>exportNote(current)} style={{padding:'7px',borderRadius:'7px',background:'none',border:'none',cursor:'pointer',color:'#312e81'}}><Download size={15}/></button>
      </div>
      <div style={{flex:1,overflow:'auto',padding:'24px 20px'}}>
        <div style={{maxWidth:'640px',margin:'0 auto'}}>
          <h1 style={{fontSize:'24px',fontWeight:'700',color:'white',marginBottom:'6px'}}>{current.title||'Untitled'}</h1>
          <div style={{fontSize:'11px',color:'#312e81',marginBottom:'20px'}}>{format(new Date(current.updatedAt),'MMM d, yyyy')}</div>
          <div style={{fontSize:'14px',color:'#c4b5fd',lineHeight:'1.8'}} dangerouslySetInnerHTML={{__html:renderMD(current.content)}}/>
        </div>
      </div>
    </div>
  );

  if (view==='edit') return (
    <div style={{minHeight:'100vh',background:'#080810',display:'flex',flexDirection:'column'}}>
      <div style={{padding:'14px 20px',borderBottom:'1px solid #1e1b4b',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <button onClick={()=>setView('list')} style={{color:'#a5b4fc',background:'none',border:'none',cursor:'pointer',fontSize:'14px',fontFamily:'Inter'}}>← Back</button>
        <div style={{display:'flex',gap:'6px'}}>
          <button onClick={()=>setView('preview')} style={{padding:'6px 12px',borderRadius:'7px',background:'#a855f715',border:'1px solid #a855f730',color:'#d8b4fe',fontSize:'12px',cursor:'pointer',fontFamily:'Inter'}}>👁 Preview</button>
          <button onClick={()=>{
            if(!current)return;
            const words=current.content.trim().split(/\s+/).filter(Boolean).length;
            const updated={...current,updatedAt:Date.now()};
            const u=notes.find(n=>n.id===updated.id)?notes.map(n=>n.id===updated.id?updated:n):[updated,...notes];
            save(u); setView('list');
          }} style={{padding:'6px 14px',borderRadius:'7px',background:'#a855f7',border:'none',color:'white',fontSize:'12px',fontWeight:'600',cursor:'pointer',fontFamily:'Inter'}}>Save</button>
        </div>
      </div>
      <div style={{flex:1,overflow:'auto',padding:'20px'}}>
        <div style={{maxWidth:'640px',margin:'0 auto'}}>
          <input value={current?.title||''} onChange={e=>setCurrent(c=>c?{...c,title:e.target.value}:c)} placeholder="Note title…"
            style={{width:'100%',background:'transparent',border:'none',borderBottom:'1px solid #1e1b4b',outline:'none',fontSize:'22px',fontWeight:'700',color:'white',paddingBottom:'12px',marginBottom:'16px',fontFamily:'Inter',caretColor:'#a855f7'}}
            onFocus={e=>e.target.style.borderColor='#a855f7'} onBlur={e=>e.target.style.borderColor='#1e1b4b'}/>
          <textarea value={current?.content||''} onChange={e=>setCurrent(c=>c?{...c,content:e.target.value}:c)}
            placeholder="Start writing in markdown..."
            rows={16} style={{width:'100%',background:'transparent',border:'none',outline:'none',resize:'none',fontSize:'14px',lineHeight:'1.8',color:'#c4b5fd',fontFamily:'"JetBrains Mono",monospace',caretColor:'#a855f7'}}
            autoFocus={!current?.content}/>
          <div style={{background:'#0e0c1f',border:'1px solid #1e1b4b',borderRadius:'12px',padding:'14px',marginTop:'12px'}}>
            <div style={{display:'flex',alignItems:'center',gap:'6px',marginBottom:'10px'}}>
              <Sparkles size={12} style={{color:'#a855f7'}}/>
              <span style={{fontSize:'11px',fontWeight:'700',color:'#d8b4fe',textTransform:'uppercase',letterSpacing:'0.08em'}}>AI ASSIST</span>
            </div>
            <div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}>
              {[{k:'improve',l:'✦ Improve'},{k:'summarize',l:'✦ Summarize'},{k:'expand',l:'✦ Expand'}].map(({k,l})=>(
                <button key={k} onClick={()=>runAI(k)} disabled={!current?.content.trim()||!!aiLoad}
                  style={{display:'flex',alignItems:'center',gap:'5px',padding:'6px 12px',borderRadius:'20px',border:`1px solid ${aiLoad===k?'#a855f7':'#1e1b4b'}`,background:aiLoad===k?'#a855f715':'transparent',color:aiLoad===k?'#d8b4fe':'#4a1d96',fontSize:'12px',cursor:current?.content.trim()&&!aiLoad?'pointer':'not-allowed',fontFamily:'Inter',opacity:!current?.content.trim()||!!aiLoad?0.5:1}}>
                  {aiLoad===k?<Loader size={10} style={{animation:'spin 1s linear infinite'}}/>:null}{l}
                </button>
              ))}
            </div>
            {aiResult&&(
              <div style={{marginTop:'10px',padding:'12px',borderRadius:'10px',background:'#a855f710',border:'1px solid #a855f725'}}>
                <p style={{fontSize:'13px',color:'#d8b4fe',lineHeight:'1.7',whiteSpace:'pre-wrap',marginBottom:'10px'}}>{aiResult}</p>
                <div style={{display:'flex',gap:'8px'}}>
                  <button onClick={()=>{setCurrent(c=>c?{...c,content:aiResult}:c);setAiR('');}} style={{padding:'5px 12px',borderRadius:'7px',background:'#a855f7',border:'none',color:'white',fontSize:'12px',fontWeight:'600',cursor:'pointer',fontFamily:'Inter'}}>Apply</button>
                  <button onClick={()=>setAiR('')} style={{padding:'5px 10px',borderRadius:'7px',background:'transparent',border:'1px solid #1e1b4b',color:'#4a1d96',fontSize:'12px',cursor:'pointer',fontFamily:'Inter'}}>Dismiss</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{minHeight:'100vh',background:'#080810',display:'flex',flexDirection:'column'}}>
      <header style={{padding:'16px 20px',borderBottom:'1px solid #1e1b4b',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
          <div style={{width:'36px',height:'36px',borderRadius:'10px',background:'linear-gradient(135deg,#a855f7,#7e22ce)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 14px #a855f730'}}><Hash size={16} color="white"/></div>
          <div><div style={{fontWeight:'700',fontSize:'16px',color:'white',lineHeight:1}}>Markdown Vault</div>
          <div style={{fontSize:'11px',color:'#4a1d96',marginTop:'2px'}}>{notes.length} note{notes.length!==1?'s':''}</div></div>
        </div>
        <button onClick={()=>{const n={id:crypto.randomUUID(),title:'',content:'',tags:[],createdAt:Date.now(),updatedAt:Date.now()};setCurrent(n);setView('edit');}}
          style={{display:'flex',alignItems:'center',gap:'5px',padding:'8px 14px',borderRadius:'9px',background:'#a855f7',border:'none',color:'white',fontSize:'13px',fontWeight:'600',cursor:'pointer',fontFamily:'Inter',boxShadow:'0 4px 12px #a855f730'}}>
          <Plus size={13}/> New note
        </button>
      </header>
      <div style={{flex:1,overflow:'auto',padding:'16px 20px'}}>
        <div style={{position:'relative',marginBottom:'14px'}}>
          <Search size={13} style={{position:'absolute',left:'11px',top:'50%',transform:'translateY(-50%)',color:'#4a1d96'}}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search notes…"
            style={{width:'100%',background:'#100c1f',border:'1px solid #1e1b4b',borderRadius:'10px',padding:'9px 12px 9px 34px',color:'white',fontSize:'13px',outline:'none',fontFamily:'Inter'}}
            onFocus={e=>e.target.style.borderColor='#a855f7'} onBlur={e=>e.target.style.borderColor='#1e1b4b'}/>
        </div>
        {filtered.length===0?(
          <div style={{textAlign:'center',padding:'60px 20px'}}>
            <div style={{fontSize:'52px',marginBottom:'16px'}}>#️⃣</div>
            <h3 style={{fontSize:'20px',fontWeight:'700',color:'white',marginBottom:'8px'}}>{notes.length===0?'Start writing':'No matches'}</h3>
            <p style={{color:'#4a1d96',fontSize:'14px',marginBottom:'24px',lineHeight:'1.6',maxWidth:'240px',margin:'0 auto 24px'}}>
              {notes.length===0?'Write in markdown with live preview and AI assistance.':'Try different search terms.'}
            </p>
            {notes.length===0&&<button onClick={()=>{const n={id:crypto.randomUUID(),title:'',content:'',tags:[],createdAt:Date.now(),updatedAt:Date.now()};setCurrent(n);setView('edit');}} style={{padding:'12px 24px',borderRadius:'10px',background:'#a855f7',border:'none',color:'white',fontSize:'14px',fontWeight:'600',cursor:'pointer',fontFamily:'Inter',boxShadow:'0 4px 16px #a855f730'}}>Create first note</button>}
          </div>
        ):(
          <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
            {[...filtered].sort((a,b)=>b.updatedAt-a.updatedAt).map(note=>(
              <div key={note.id} style={{background:'#100c1f',border:'1px solid #1e1b4b',borderRadius:'12px',padding:'14px',cursor:'pointer',transition:'all 0.2s'}}
                onClick={()=>{setCurrent(note);setView('edit');}}
                onMouseEnter={e=>e.currentTarget.style.borderColor='#a855f730'} onMouseLeave={e=>e.currentTarget.style.borderColor='#1e1b4b'}>
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:'10px'}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{color:'white',fontSize:'14px',fontWeight:'500',marginBottom:'3px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{note.title||'Untitled'}</div>
                    <div style={{color:'#4a1d96',fontSize:'11px',marginBottom:'5px'}}>{format(new Date(note.updatedAt),'MMM d, yyyy')} · {note.content.trim().split(/\s+/).filter(Boolean).length} words</div>
                    <div style={{color:'#6b21a8',fontSize:'12px',lineHeight:'1.4',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',fontFamily:'monospace'}}>{note.content.slice(0,100)}</div>
                  </div>
                  <div style={{display:'flex',gap:'4px',flexShrink:0}}>
                    <button onClick={e=>{e.stopPropagation();exportNote(note);}} style={{padding:'5px',background:'none',border:'none',cursor:'pointer',color:'#4a1d96'}}><Download size={13}/></button>
                    <button onClick={e=>{e.stopPropagation();save(notes.filter(n=>n.id!==note.id));}} style={{padding:'5px',background:'none',border:'none',cursor:'pointer',color:'#4a1d96'}}><Trash2 size={13}/></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
