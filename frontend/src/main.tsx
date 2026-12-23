import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
type Page = "overview" | "resume" | "matches" | "roadmap" | "assistant";
type Match = { id?: string; title?: string; company?: string; match_score?: number; skill_coverage?: number; tfidf_similarity?: number; matched_skills?: string[]; missing_skills?: string[] };
type Analysis = { filename?: string; skills?: string[]; quality?: { quality_score?: number; word_count?: number; tips?: string[] }; job_matches?: Match[]; roadmap?: string; provider_used?: string };
type ChatResult = { answer?: string; provider_used?: string; sources?: {source?: string; score?: number|string; text?: string}[] };
const nav: {id:Page; label:string; icon:string; hint:string}[] = [
  {id:"overview",label:"Overview",icon:"◫",hint:"Your career snapshot"},
  {id:"resume",label:"Resume Analyzer",icon:"▤",hint:"Extract skills and review resume quality"},
  {id:"matches",label:"Job Matching",icon:"◎",hint:"Explore role compatibility"},
  {id:"roadmap",label:"Career Roadmap",icon:"⌁",hint:"Turn skill gaps into a learning plan"},
  {id:"assistant",label:"AI Career Assistant",icon:"✧",hint:"Ask questions grounded in career guides"},
];
const prompts = [
  "What skills do I need to become an AI Engineer?",
  "How does RAG architecture work?",
  "What is required for a Data Analyst role?",
  "Give me a Full-Stack Developer learning roadmap.",
];
function App() {
  const [page,setPage] = useState<Page>("overview");
  const [provider,setProvider] = useState("gemini");
  const [file,setFile] = useState<File|null>(null);
  const [targetRole,setTargetRole] = useState("");
  const [analysis,setAnalysis] = useState<Analysis|null>(null);
  const [chatResult,setChatResult] = useState<ChatResult|null>(null);
  const [question,setQuestion] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [health,setHealth] = useState<"checking"|"online"|"offline">("checking");
  const [expandedSources,setExpandedSources] = useState<number[]>([]);
  const [mobileNav,setMobileNav] = useState(false);

  React.useEffect(() => {
    fetch(`${API_BASE}/health`).then(r => { if(!r.ok) throw new Error(); return r.json(); })
      .then(() => setHealth("online")).catch(() => setHealth("offline"));
  }, []);

  const matches = useMemo(() => [...(analysis?.job_matches || [])].sort((a,b)=>(b.match_score||0)-(a.match_score||0)),[analysis]);
  const score = Math.max(0,Math.min(100,Number(analysis?.quality?.quality_score)||0));
  const topMatch = matches[0];
  const title = nav.find(n=>n.id===page)?.label || "Overview";
  const subtitle = nav.find(n=>n.id===page)?.hint || "";

  async function analyzeResume(e:React.FormEvent) {
    e.preventDefault(); if(!file) return;
    setLoading(true); setError(""); setNotice("");
    try {
      const body=new FormData(); body.append("file",file); body.append("target_role",targetRole); body.append("provider",provider);
      const response=await fetch(`${API_BASE}/api/analyze-resume`,{method:"POST",body});
      const data=await response.json(); if(!response.ok) throw new Error(data.detail || "Resume analysis failed.");
      setAnalysis(data); setNotice("Resume analysis completed. Your dashboard has been updated."); setPage("overview");
    } catch(err) { setError(err instanceof Error?err.message:"Unable to analyze this resume."); }
    finally { setLoading(false); }
  }
  async function ask(q:string) {
    if(!q.trim()) return;
    setLoading(true); setError(""); setChatResult(null);
    try {
      const response=await fetch(`${API_BASE}/api/rag-chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:q,provider})});
      const data=await response.json(); if(!response.ok) throw new Error(data.detail || "Could not get an answer.");
      setChatResult(data);
    } catch(err) { setError(err instanceof Error?err.message:"Unable to contact the career assistant."); }
    finally { setLoading(false); }
  }
  function go(next:Page){setPage(next);setError("");setNotice("");setMobileNav(false);}

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"sidebar-open":""}`}>
      <div className="brand"><div className="brand-mark">✦</div><div><strong>CareerPilot <em>AI</em></strong><small>CAREER INTELLIGENCE</small></div></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="navigation">{nav.map(item=><button key={item.id} className={`nav-item ${page===item.id?"active":""}`} onClick={()=>go(item.id)}><span className="nav-icon">{item.icon}</span><span>{item.label}</span>{page===item.id&&<i/>}</button>)}</nav>
      <div className="sidebar-spacer"/>
      <div className="engine-box"><label htmlFor="provider">AI ENGINE</label><select id="provider" value={provider} onChange={e=>setProvider(e.target.value)}><option value="gemini">Google Gemini</option><option value="claude">Anthropic Claude</option><option value="local">Local fallback</option></select><p>Choose the provider used for AI-generated responses.</p></div>
      <div className="sidebar-foot"><span className="foot-mark">✦</span><span>CareerPilot AI <small>Version 2.0</small></span></div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu" onClick={()=>setMobileNav(v=>!v)} aria-label="Toggle navigation">☰</button>
        <div><div className="eyebrow">CAREER WORKSPACE / {title.toUpperCase()}</div><h1>{title}</h1><p>{subtitle}</p></div>
        <div className={`api-status ${health}`}><span className="status-dot"/>{health==="online"?"API connected":health==="offline"?"API offline":"Checking API"}</div>
      </header>
      <div className="content">
        {error&&<div className="alert error"><b>Something went wrong</b><span>{error}</span></div>}
        {notice&&<div className="alert success"><b>All set</b><span>{notice}</span></div>}

        {page==="overview"&&<Overview analysis={analysis} score={score} topMatch={topMatch} onNavigate={go} />}
        {page==="resume"&&<section className="page-stack">
          <PageIntro kicker="YOUR PROFILE" heading="Understand your resume" text="Upload a resume to extract technical skills, review quality signals, and generate a role-focused career plan."/>
          <form className="panel upload-panel" onSubmit={analyzeResume}>
            <div className="panel-heading"><div><h2>Resume upload</h2><p>PDF, DOCX, or TXT · Choose a file from your device</p></div><span className="step-tag">01 / ANALYZE</span></div>
            <label className="dropzone"><input type="file" accept=".pdf,.docx,.txt" onChange={e=>setFile(e.target.files?.[0]||null)}/><span className="upload-symbol">↑</span><strong>{file?file.name:"Drop your resume here or browse files"}</strong><small>{file?`${(file.size/1024).toFixed(1)} KB selected`:"Supported formats: PDF, DOCX, TXT"}</small></label>
            <div className="form-row"><label className="field"><span>Target role <small>OPTIONAL</small></span><input value={targetRole} onChange={e=>setTargetRole(e.target.value)} placeholder="e.g. AI Engineer"/></label><button className="button primary" disabled={!file||loading}>{loading?<><span className="spinner"/> Analyzing…</>:"Analyze resume →"}</button></div>
            <p className="privacy-note">Your resume is sent to your local backend for processing. Avoid uploading sensitive personal information to public demos.</p>
          </form>
          {analysis&&<><div className="section-heading"><div><span className="eyebrow">LATEST RESULT</span><h2>Resume quality report</h2></div><span className="provider-tag">{analysis.provider_used||provider}</span></div><div className="panel quality-panel"><ScoreRing score={score}/><div className="quality-copy"><h3>{analysis.filename||"Uploaded resume"}</h3><p>{analysis.skills?.length||0} detected skills <span>·</span> {analysis.quality?.word_count||0} words</p><div className="skill-list">{(analysis.skills||[]).map(s=><span className="skill" key={s}>{s}</span>)}</div>{analysis.quality?.tips?.length? <ul className="tips">{analysis.quality.tips.map((t,i)=><li key={i}>{t}</li>)}</ul>:null}</div></div></>}
        </section>}

        {page==="matches"&&<section className="page-stack"><PageIntro kicker="ROLE DISCOVERY" heading="Find your strongest role matches" text="Compare your detected skills with the six predefined demo job profiles. Scores are heuristic estimates, not hiring predictions."/>
          {!analysis?<EmptyState icon="◎" title="Analyze a resume first" text="Your ranked role matches will appear here after you upload and analyze a resume." action="Go to resume analyzer" onClick={()=>go("resume")}/>:<><div className="match-summary"><div><span className="eyebrow">TOP MATCH</span><h2>{topMatch?.title||"No match available"}</h2><p>{topMatch?.company||"Predefined demo profile"}</p></div><strong>{topMatch?.match_score??0}<small>% MATCH</small></strong></div><div className="match-list">{matches.map((m,i)=><article className="match-card" key={m.id||m.title||i}><div className="match-top"><div className="rank">0{i+1}</div><div className="match-name"><h3>{m.title}</h3><p>{m.company||"Career profile"}</p></div><b className="match-percent">{m.match_score??0}%</b></div><div className="bar-track"><span style={{width:`${Math.max(0,Math.min(100,m.match_score||0))}%`}}/></div><div className="match-metrics"><span>Skill coverage <b>{m.skill_coverage??0}%</b></span><span>TF-IDF similarity <b>{m.tfidf_similarity??0}%</b></span></div><div className="skill-columns"><div><label>Matched skills</label><div className="skill-list">{(m.matched_skills||[]).map(s=><span className="skill positive" key={s}>✓ {s}</span>)}</div></div><div><label>Skills to develop</label><div className="skill-list">{(m.missing_skills||[]).map(s=><span className="skill missing" key={s}>+ {s}</span>)}</div></div></div></article>)}</div></>}
        </section>}

        {page==="roadmap"&&<section className="page-stack"><PageIntro kicker="YOUR NEXT STEPS" heading="Build your career roadmap" text="A four-week plan generated from your resume analysis and job-match results."/>
          {!analysis?<EmptyState icon="⌁" title="Your roadmap is waiting" text="Analyze your resume to generate a personalized learning roadmap." action="Analyze resume" onClick={()=>go("resume")}/>:<div className="panel roadmap-panel"><div className="roadmap-head"><div><span className="eyebrow">PERSONALIZED LEARNING PLAN</span><h2>Four weeks of focused growth</h2></div><span className="provider-tag">{analysis.provider_used||provider}</span></div><div className="roadmap-content">{analysis.roadmap||"No roadmap was returned by the AI service."}</div><div className="roadmap-note">Tip: Break each recommendation into small sessions and track your progress outside this demo.</div></div>}
        </section>}

        {page==="assistant"&&<section className="page-stack"><PageIntro kicker="KNOWLEDGE-ASSISTED AI" heading="Ask your career assistant" text="Get career guidance grounded in the local career-guide documents retrieved by the RAG pipeline."/><div className="panel chat-panel"><div className="chat-welcome"><div className="assistant-avatar">✧</div><div><h2>What would you like to work toward?</h2><p>Ask about skills, career paths, learning plans, or technical concepts.</p></div></div><div className="prompt-grid">{prompts.map(p=><button className="prompt" key={p} onClick={()=>{setQuestion(p);ask(p)}}>{p}<span>↗</span></button>)}</div><form className="chat-compose" onSubmit={e=>{e.preventDefault();ask(question)}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask a career question…"/><button className="button primary" disabled={loading||!question.trim()}>{loading?"Thinking…":"Send ↑"}</button></form>{chatResult&&<div className="answer-block"><div className="answer-meta"><b>CareerPilot response</b><span>{chatResult.provider_used||provider}</span></div><div className="answer-text">{chatResult.answer}</div>{chatResult.sources?.length? <div className="sources"><h3>Retrieved knowledge <small>{chatResult.sources.length} passages</small></h3>{chatResult.sources.map((s,i)=><div className="source" key={i}><button onClick={()=>setExpandedSources(old=>old.includes(i)?old.filter(x=>x!==i):[...old,i])}><span>{s.source||`Source ${i+1}`}</span><b>Similarity: {s.score??"—"} {expandedSources.includes(i)?"−":"+"}</b></button>{expandedSources.includes(i)&&<p>{s.text}</p>}</div>)}</div>:null}</div>}</div></section>}
      </div>
    </main>
  </div>;
}
function PageIntro({kicker,heading,text}:{kicker:string;heading:string;text:string}){return <div className="page-intro"><span className="eyebrow">{kicker}</span><h2>{heading}</h2><p>{text}</p></div>}
function ScoreRing({score}:{score:number}){return <div className="score-ring" style={{"--score":`${score}%`} as React.CSSProperties}><div><strong>{score}</strong><small>/ 100</small></div></div>}
function EmptyState({icon,title,text,action,onClick}:{icon:string;title:string;text:string;action:string;onClick:()=>void}){return <div className="panel empty-state"><span>{icon}</span><h3>{title}</h3><p>{text}</p><button className="button secondary" onClick={onClick}>{action} →</button></div>}
function Overview({analysis,score,topMatch,onNavigate}:{analysis:Analysis|null;score:number;topMatch:Match|undefined;onNavigate:(p:Page)=>void}){
 const skills=analysis?.skills||[];
 return <section className="page-stack">
  <div className="hero"><div><span className="hero-kicker">YOUR CAREER, WITH CLARITY</span><h2>Make your next move<br/><em>with confidence.</em></h2><p>Turn your resume into a clearer picture of your strengths, opportunities, and next steps.</p><button className="button hero-button" onClick={()=>onNavigate("resume")}>{analysis?"Analyze another resume":"Start with your resume"} <span>→</span></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-core">✦</div><div className="float-card float-top"><span>✧</span><div><b>Career clarity</b><small>One step at a time</small></div></div><div className="float-card float-bottom"><span>↗</span><div><b>Skills to growth</b><small>Discover your path</small></div></div></div></div>
  <div className="section-heading"><div><span className="eyebrow">YOUR SNAPSHOT</span><h2>Career overview</h2></div><span className="muted">{analysis?"Based on latest analysis":"Waiting for your first analysis"}</span></div>
  <div className="stats-grid"><Stat label="Skills detected" value={analysis?String(skills.length):"—"} icon="◇" note={analysis?"From your resume":"Upload a resume to begin"}/><Stat label="Resume quality" value={analysis?`${score}/100`:"—"} icon="◉" note={analysis?"Heuristic quality score":"No analysis yet"}/><Stat label="Top role match" value={analysis?`${topMatch?.match_score??0}%`:"—"} icon="◎" note={topMatch?.title||"Role match will appear here"}/><Stat label="Learning plan" value={analysis?"4 weeks":"—"} icon="⌁" note={analysis?"Personalized roadmap":"Generated after analysis"}/></div>
  <div className="overview-grid"><div className="panel overview-panel"><div className="panel-heading"><div><h2>Top job match</h2><p>Highest-ranked predefined role profile</p></div><button className="text-button" onClick={()=>onNavigate("matches")}>View all →</button></div>{analysis&&topMatch?<><div className="top-role"><div className="role-icon">◎</div><div><h3>{topMatch.title}</h3><p>{topMatch.company||"Career profile"}</p></div><strong>{topMatch.match_score??0}%</strong></div><div className="bar-track"><span style={{width:`${Math.min(100,topMatch.match_score||0)}%`}}/></div><div className="match-metrics"><span>Skill coverage <b>{topMatch.skill_coverage??0}%</b></span><span>TF-IDF <b>{topMatch.tfidf_similarity??0}%</b></span></div></>:<EmptyInline text="Your strongest role match will show here after resume analysis." action={()=>onNavigate("resume")}/>}</div>
   <div className="panel overview-panel"><div className="panel-heading"><div><h2>Detected skills</h2><p>Technical skills found in your resume</p></div><span className="count-pill">{skills.length}</span></div>{skills.length?<div className="skill-list">{skills.slice(0,14).map(s=><span className="skill" key={s}>{s}</span>)}</div>:<EmptyInline text="Upload a resume to see your extracted skills." action={()=>onNavigate("resume")}/>}</div></div>
  <div className="quick-actions"><button onClick={()=>onNavigate("resume")}><span>▤</span><div><b>Analyze resume</b><small>Review skills and quality</small></div><i>→</i></button><button onClick={()=>onNavigate("roadmap")}><span>⌁</span><div><b>View career roadmap</b><small>Explore your learning plan</small></div><i>→</i></button><button onClick={()=>onNavigate("assistant")}><span>✧</span><div><b>Ask AI assistant</b><small>Get career guidance</small></div><i>→</i></button></div>
 </section>
}
function Stat({label,value,icon,note}:{label:string;value:string;icon:string;note:string}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></div>}
function EmptyInline({text,action}:{text:string;action:()=>void}){return <div className="empty-inline"><p>{text}</p><button className="text-button" onClick={action}>Get started →</button></div>}
createRoot(document.getElementById("root")!).render(<App/>);
