import { useState, useEffect } from "react";
import { loadData, saveData } from './storage.js';
import { ADMIN_PIN, STAGES, ASSET_TYPES, SEED_ASSETS } from './data.js';

// ── DESIGN TOKENS ─────────────────────────────────────────────────────────────
const C = {
  teal:"#0E7490", tealMid:"#0891B2", tealLight:"#CFFAFE", tealXL:"#F0FDFF",
  navy:"#0C1F2C", navyMid:"#1A2F3E",
  slate:"#475569", muted:"#94A3B8",
  line:"#E2E8F0", surface:"#F8FAFC", white:"#FFFFFF",
  green:"#10B981", amber:"#F59E0B", red:"#EF4444", redLight:"#FEF2F2",
  cyan:"#06B6D4",
};

const FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'DM Sans', sans-serif; background: ${C.surface}; color: ${C.navy}; }
  input, textarea, select, button { font-family: 'DM Sans', sans-serif; }
  a { text-decoration: none; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: ${C.line}; border-radius: 4px; }
`;

// ── TYPE HELPERS ──────────────────────────────────────────────────────────────
const dm    = (size, weight=400) => ({ fontFamily:"'DM Sans',sans-serif",  fontWeight:weight, fontSize:size });
const dmm   = (size)             => ({ fontFamily:"'DM Mono',monospace",   fontWeight:500,    fontSize:size });

// ── CLARODA LOGO SVG ──────────────────────────────────────────────────────────
function ClarodoLogo({ height = 28, dark = false }) {
  const text = dark ? C.navy : "#FFFFFF";
  const scale = height / 28;
  const w = Math.round(160 * scale);
  return (
    <svg width={w} height={height} viewBox="0 0 160 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Hexagonal chain icon — two interlocked C-shapes */}
      <path d="M10 7 L4 10.5 L4 17.5 L10 21 L14 18.8 L10 16.5 L8 15 L8 13 L10 11.5 L14 9.2 Z" fill="#06B6D4"/>
      <path d="M18 7 L22 9.2 L26 11.5 L28 13 L28 15 L26 16.5 L22 18.8 L18 21 L14 18.8 L18 16.5 L20 15 L20 13 L18 11.5 L14 9.2 Z" fill="#06B6D4" opacity="0.75"/>
      <path d="M14 9.2 L10 11.5 L10 16.5 L14 18.8 L18 16.5 L18 11.5 Z" fill="#0891B2" opacity="0.5"/>
      {/* Wordmark */}
      <text x="36" y="20" fill={text} fontSize="14" fontWeight="700" fontFamily="'DM Sans',sans-serif" letterSpacing="2.5">CLARODA</text>
    </svg>
  );
}

// ── ATOMS ─────────────────────────────────────────────────────────────────────
function Pill({ children, bg, color, style={} }) {
  return (
    <span style={{ ...dm(10,600), textTransform:"uppercase", letterSpacing:"0.07em", padding:"2px 7px", borderRadius:3, background:bg, color, whiteSpace:"nowrap", ...style }}>
      {children}
    </span>
  );
}

function Btn({ children, onClick, variant="primary", small=false, style={}, disabled=false }) {
  const variants = {
    primary: { bg:C.teal,    color:"#fff",   border:"none"                          },
    ghost:   { bg:"transparent", color:C.teal, border:`1px solid ${C.teal}`         },
    muted:   { bg:C.surface, color:C.slate,  border:`1px solid ${C.line}`           },
    danger:  { bg:C.redLight,color:"#991B1B",border:`1px solid #FECACA`             },
    navy:    { bg:C.navy,    color:"#fff",   border:"none"                          },
  };
  const v = variants[variant];
  return (
    <button onClick={onClick} disabled={disabled} style={{
      ...dm(small?11:13, 600), padding: small?"5px 12px":"9px 20px",
      borderRadius:7, background:v.bg, color:v.color, border:v.border,
      opacity: disabled ? 0.4 : 1, cursor: disabled ? "default" : "pointer",
      transition:"all 0.15s", ...style,
    }}>{children}</button>
  );
}

function Field({ label, children, style={} }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6, ...style }}>
      <label style={{ ...dm(11,600), color:C.muted, textTransform:"uppercase", letterSpacing:"0.07em" }}>{label}</label>
      {children}
    </div>
  );
}

function Inp({ value, onChange, placeholder, type="text", style={} }) {
  return (
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
      style={{ ...dm(13), padding:"9px 12px", borderRadius:7, border:`1px solid ${C.line}`, color:C.navy, outline:"none", width:"100%", background:C.white, ...style }}
    />
  );
}

function Sel({ value, onChange, options, style={} }) {
  return (
    <select value={value} onChange={e=>onChange(e.target.value)}
      style={{ ...dm(13), padding:"9px 12px", borderRadius:7, border:`1px solid ${C.line}`, color:C.navy, background:C.white, outline:"none", appearance:"none", width:"100%", ...style }}>
      {options.map(o => <option key={o.value||o} value={o.value||o}>{o.label||o}</option>)}
    </select>
  );
}

// ── STAT CARD ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, accent }) {
  return (
    <div style={{ background:C.white, borderRadius:10, padding:"18px 20px", border:`1px solid ${C.line}`, borderTop:`2px solid ${accent}` }}>
      <div style={{ ...dm(28,700), color:C.navy, lineHeight:1 }}>{value}</div>
      <div style={{ ...dm(12), color:C.muted, marginTop:6 }}>{label}</div>
    </div>
  );
}

// ── DRIVE LINK ROW ────────────────────────────────────────────────────────────
function DriveLink({ label, url, isAdmin, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(url || "");
  function save() { onEdit(val.trim()); setEditing(false); }
  if (!isAdmin && !url) return null;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, minHeight:24 }}>
      <span style={{ ...dmm(10), color:C.muted, width:36, flexShrink:0, letterSpacing:"0.03em" }}>{label}</span>
      {editing ? (
        <div style={{ display:"flex", gap:5, flex:1 }}>
          <input value={val} onChange={e=>setVal(e.target.value)} autoFocus
            onKeyDown={e=>{ if(e.key==="Enter") save(); if(e.key==="Escape") setEditing(false); }}
            placeholder="Paste Drive URL or folder link…"
            style={{ flex:1, ...dm(11), padding:"4px 9px", borderRadius:5, border:`1px solid ${C.teal}`, color:C.navy, outline:"none" }}
          />
          <Btn onClick={save} small variant="primary">Save</Btn>
          <Btn onClick={()=>setEditing(false)} small variant="muted">✕</Btn>
        </div>
      ) : url ? (
        <div style={{ display:"flex", alignItems:"center", gap:8, flex:1 }}>
          <a href={url} target="_blank" rel="noreferrer" style={{ ...dm(11,600), color:C.teal, display:"flex", alignItems:"center", gap:4 }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            Open
          </a>
          {isAdmin && <button onClick={()=>{ setVal(url); setEditing(true); }} style={{ ...dm(10), color:C.muted, background:"none", border:"none", padding:0, cursor:"pointer" }}>edit</button>}
        </div>
      ) : (
        <button onClick={()=>setEditing(true)} style={{ ...dm(11), color:C.muted, background:"none", border:`1px dashed ${C.line}`, borderRadius:5, padding:"2px 9px", cursor:"pointer" }}>
          + Add link
        </button>
      )}
    </div>
  );
}

// ── ASSET CARD ────────────────────────────────────────────────────────────────
function AssetCard({ asset, usage, isAdmin, onToggleUse, onOutcomeChange, onLinkChange, projectContext }) {
  const [editOutcome, setEditOutcome] = useState(false);
  const [outcomeVal, setOutcomeVal]   = useState(usage?.outcome || "");
  const inUse = usage?.inUse || false;

  function saveOutcome() { onOutcomeChange(outcomeVal); setEditOutcome(false); }

  const statusStyle = {
    "ready":  { bg:C.tealXL,  color:C.teal  },
    "in-use": { bg:C.teal,    color:"#fff"  },
    "draft":  { bg:C.surface, color:C.muted },
  }[asset.status] || { bg:C.surface, color:C.muted };

  return (
    <div style={{
      background:C.white, borderRadius:10,
      border:`1px solid ${inUse ? C.tealMid : C.line}`,
      overflow:"hidden", transition:"border-color 0.2s",
      display:"flex", flexDirection:"column",
    }}>
      <div style={{ height:2, background: inUse ? C.teal : asset.ai ? C.tealLight : C.line, flexShrink:0 }} />
      <div style={{ padding:"15px 17px", display:"flex", flexDirection:"column", gap:10, flex:1 }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
          <div style={{ ...dm(13,600), color:C.navy, lineHeight:1.4, flex:1 }}>{asset.name}</div>
          <div style={{ display:"flex", gap:4, flexShrink:0, flexWrap:"wrap", justifyContent:"flex-end" }}>
            {asset.ai && <Pill bg={C.tealXL} color={C.teal}>AI</Pill>}
            <Pill bg={statusStyle.bg} color={statusStyle.color}>{asset.status}</Pill>
          </div>
        </div>

        <div style={{ ...dm(11.5), color:C.slate, lineHeight:1.6 }}>{asset.desc}</div>

        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ ...dmm(10), color:C.muted, letterSpacing:"0.04em" }}>{asset.type.toUpperCase()}</span>
          {STAGES.find(s=>s.id===asset.stage) && (
            <span style={{ ...dmm(10), color:C.muted }}>{STAGES.find(s=>s.id===asset.stage)?.short}</span>
          )}
        </div>

        {/* POC */}
        {(asset.pocName || asset.pocEmail) && (
          <div style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 10px", background:C.surface, borderRadius:6 }}>
            <div style={{ width:22, height:22, borderRadius:"50%", background:C.tealXL, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <span style={{ ...dm(9,700), color:C.teal }}>{asset.pocName?.[0]?.toUpperCase()||"?"}</span>
            </div>
            <div>
              {asset.pocName && <div style={{ ...dm(11,600), color:C.navy }}>{asset.pocName}</div>}
              {asset.pocEmail && <a href={`mailto:${asset.pocEmail}`} style={{ ...dm(10), color:C.teal }}>{asset.pocEmail}</a>}
            </div>
          </div>
        )}

        {/* Three links */}
        <div style={{ borderTop:`1px solid ${C.line}`, paddingTop:10, display:"flex", flexDirection:"column", gap:6 }}>
          <DriveLink label="Asset"  url={asset.assetUrl} isAdmin={isAdmin} onEdit={u=>onLinkChange(asset.id,"assetUrl",u)} />
          <DriveLink label="Guide"  url={asset.guideUrl} isAdmin={isAdmin} onEdit={u=>onLinkChange(asset.id,"guideUrl",u)} />
          <DriveLink label="Other"  url={asset.otherUrl} isAdmin={isAdmin} onEdit={u=>onLinkChange(asset.id,"otherUrl",u)} />
        </div>

        {/* Mark in use */}
        {projectContext && (
          <div style={{ borderTop:`1px solid ${C.line}`, paddingTop:10, display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <span style={{ ...dm(11), color: inUse ? C.teal : C.muted }}>{inUse ? "Active on this project" : "Not in use"}</span>
              <button onClick={onToggleUse} style={{
                ...dm(10,600), padding:"4px 12px", borderRadius:20,
                border:`1px solid ${inUse ? C.teal : C.line}`,
                background: inUse ? C.teal : C.white, color: inUse ? "#fff" : C.slate,
                cursor:"pointer", transition:"all 0.15s",
              }}>{inUse ? "✓ In Use" : "Mark In Use"}</button>
            </div>
            {inUse && (editOutcome ? (
              <div style={{ display:"flex", gap:6 }}>
                <input value={outcomeVal} onChange={e=>setOutcomeVal(e.target.value)}
                  placeholder="One-line outcome or note…" autoFocus
                  onKeyDown={e=>{ if(e.key==="Enter") saveOutcome(); }}
                  style={{ flex:1, ...dm(11), padding:"5px 9px", borderRadius:6, border:`1px solid ${C.teal}`, color:C.navy, outline:"none" }}
                />
                <Btn onClick={saveOutcome} small>Save</Btn>
                <Btn onClick={()=>setEditOutcome(false)} small variant="muted">✕</Btn>
              </div>
            ) : (
              <div onClick={()=>setEditOutcome(true)} style={{ ...dm(11), color:usage?.outcome?C.navy:C.muted, background:C.surface, borderRadius:6, padding:"6px 10px", cursor:"text", lineHeight:1.5 }}>
                {usage?.outcome || "Add outcome or status note…"}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── ASSET FORM MODAL ──────────────────────────────────────────────────────────
function AssetFormModal({ asset, onSave, onClose }) {
  const isEdit = !!asset;
  const blank = { name:"", stage:"presales", type:"Template", status:"draft", ai:false, desc:"", assetUrl:"", guideUrl:"", otherUrl:"", pocName:"", pocEmail:"", retired:false };
  const [form, setForm] = useState(asset || blank);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  function handleSave() {
    if (!form.name.trim()) return;
    onSave({ ...form, id: asset?.id || Date.now() });
  }

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(12,31,44,0.55)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ background:C.white, borderRadius:14, padding:28, width:"100%", maxWidth:560, maxHeight:"92vh", overflowY:"auto", boxShadow:"0 24px 80px rgba(0,0,0,0.2)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
          <div style={{ ...dm(18,700), color:C.navy }}>{isEdit ? "Edit Asset" : "New Asset"}</div>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:20, color:C.muted, cursor:"pointer", lineHeight:1 }}>✕</button>
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          <Field label="Asset Name *">
            <Inp value={form.name} onChange={v=>set("name",v)} placeholder="e.g. SQL Server Migration Runbook" />
          </Field>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <Field label="Stage">
              <Sel value={form.stage} onChange={v=>set("stage",v)} options={STAGES.map(s=>({value:s.id,label:s.label}))} />
            </Field>
            <Field label="Type">
              <Sel value={form.type} onChange={v=>set("type",v)} options={ASSET_TYPES.map(t=>({value:t,label:t}))} />
            </Field>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <Field label="Status">
              <Sel value={form.status} onChange={v=>set("status",v)} options={[{value:"draft",label:"Draft"},{value:"ready",label:"Ready"},{value:"in-use",label:"In Use"}]} />
            </Field>
            <Field label="AI-Powered">
              <div style={{ display:"flex", alignItems:"center", gap:10, paddingTop:8 }}>
                <div onClick={()=>set("ai",!form.ai)} style={{ width:38, height:22, borderRadius:11, background:form.ai?C.teal:"#E2E8F0", position:"relative", cursor:"pointer", transition:"background 0.2s" }}>
                  <div style={{ position:"absolute", top:3, left:form.ai?19:3, width:16, height:16, borderRadius:"50%", background:"#fff", transition:"left 0.2s" }} />
                </div>
                <span style={{ ...dm(12), color:C.slate }}>{form.ai ? "Yes" : "No"}</span>
              </div>
            </Field>
          </div>

          <Field label="Description">
            <textarea value={form.desc} onChange={e=>set("desc",e.target.value)} placeholder="Brief description of what this asset does…"
              style={{ ...dm(13), padding:"9px 12px", borderRadius:7, border:`1px solid ${C.line}`, color:C.navy, outline:"none", width:"100%", minHeight:72, resize:"vertical" }}
            />
          </Field>

          <div style={{ ...dm(12,600), color:C.slate, paddingTop:4, borderTop:`1px solid ${C.line}` }}>Point of Contact</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <Field label="Name">
              <Inp value={form.pocName} onChange={v=>set("pocName",v)} placeholder="e.g. Meena K" />
            </Field>
            <Field label="Email">
              <Inp value={form.pocEmail} onChange={v=>set("pocEmail",v)} placeholder="meena@claroda.com" type="email" />
            </Field>
          </div>

          <div style={{ ...dm(12,600), color:C.slate, paddingTop:4, borderTop:`1px solid ${C.line}` }}>Links</div>
          <Field label="Asset Link"><Inp value={form.assetUrl} onChange={v=>set("assetUrl",v)} placeholder="Drive URL or folder" /></Field>
          <Field label="Guide Link"><Inp value={form.guideUrl} onChange={v=>set("guideUrl",v)} placeholder="Drive URL or folder" /></Field>
          <Field label="Other Link"><Inp value={form.otherUrl} onChange={v=>set("otherUrl",v)} placeholder="One-pager, video, Drive folder…" /></Field>
        </div>

        <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:24 }}>
          <Btn onClick={onClose} variant="muted">Cancel</Btn>
          <Btn onClick={handleSave} variant="primary">{isEdit ? "Save Changes" : "Add Asset"}</Btn>
        </div>
      </div>
    </div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [name, setName]       = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [pin, setPin]         = useState("");
  const [err, setErr]         = useState(false);

  function handleLogin() {
    if (!name.trim()) return;
    if (isAdmin && pin !== ADMIN_PIN) { setErr(true); return; }
    onLogin({ name:name.trim(), isAdmin });
  }

  return (
    <div style={{ minHeight:"100vh", background:C.navy, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ width:"100%", maxWidth:400 }}>
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ display:"inline-flex", justifyContent:"center", marginBottom:16 }}>
            <ClarodoLogo height={32} dark={false} />
          </div>
          <div style={{ ...dm(11,500), color:C.muted, letterSpacing:"0.1em", textTransform:"uppercase", marginTop:8 }}>AI-Assisted Delivery Framework</div>
        </div>

        <div style={{ background:C.navyMid, borderRadius:14, padding:32, border:"1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ ...dm(18,700), color:"#fff", marginBottom:4 }}>Sign In</div>
          <div style={{ ...dm(12), color:C.muted, marginBottom:24 }}>Enter your name to access CLAID</div>

          <Field label="Your Name" style={{ marginBottom:16 }}>
            <input value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()}
              placeholder="e.g. Meena K"
              style={{ ...dm(14), padding:"10px 13px", borderRadius:8, border:"1px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.06)", color:"#fff", outline:"none", width:"100%" }}
            />
          </Field>

          <div style={{ marginBottom: isAdmin ? 14 : 24 }}>
            <label style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer" }}>
              <div onClick={()=>{ setIsAdmin(!isAdmin); setErr(false); setPin(""); }} style={{ width:38, height:22, borderRadius:11, background:isAdmin?C.teal:"rgba(255,255,255,0.1)", position:"relative", transition:"background 0.2s", flexShrink:0, cursor:"pointer" }}>
                <div style={{ position:"absolute", top:3, left:isAdmin?19:3, width:16, height:16, borderRadius:"50%", background:"#fff", transition:"left 0.2s" }} />
              </div>
              <span style={{ ...dm(12,500), color:C.muted }}>Sign in as Admin</span>
            </label>
          </div>

          {isAdmin && (
            <Field label="Admin PIN" style={{ marginBottom:24 }}>
              <input value={pin} onChange={e=>{ setPin(e.target.value); setErr(false); }} onKeyDown={e=>e.key==="Enter"&&handleLogin()}
                type="password" placeholder="Enter PIN"
                style={{ ...dm(14), padding:"10px 13px", borderRadius:8, border:`1px solid ${err?"#EF4444":"rgba(255,255,255,0.1)"}`, background:"rgba(255,255,255,0.06)", color:"#fff", outline:"none", width:"100%" }}
              />
              {err && <div style={{ ...dm(11), color:"#EF4444", marginTop:5 }}>Incorrect PIN. Please try again.</div>}
            </Field>
          )}

          <button onClick={handleLogin} disabled={!name.trim()} style={{
            width:"100%", ...dm(14,600), padding:"11px", borderRadius:8,
            background:name.trim()?C.teal:"rgba(255,255,255,0.1)", color:"#fff", border:"none",
            cursor:name.trim()?"pointer":"default", transition:"background 0.2s",
          }}>Continue →</button>
        </div>
      </div>
    </div>
  );
}

// ── TOPBAR ────────────────────────────────────────────────────────────────────
function Topbar({ user, nav, setNav, onLogout }) {
  const NAV_ITEMS = [
    { id:"projects",  label:"Projects"        },
    { id:"registry",  label:"Asset Registry"  },
    { id:"analytics", label:"Analytics"       },
    ...(user.isAdmin ? [{ id:"manage", label:"Asset Management" }] : []),
  ];
  return (
    <div style={{ background:C.navy, height:54, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 28px", position:"sticky", top:0, zIndex:100 }}>
      <ClarodoLogo height={24} dark={false} />

      <div style={{ display:"flex", gap:2 }}>
        {NAV_ITEMS.map(n => (
          <button key={n.id} onClick={()=>setNav(n.id)} style={{
            ...dm(12,500), padding:"5px 14px", borderRadius:6, border:"none",
            background: nav===n.id ? "rgba(255,255,255,0.12)" : "transparent",
            color: nav===n.id ? "#fff" : "rgba(255,255,255,0.5)",
            transition:"all 0.15s", cursor:"pointer",
          }}>{n.label}</button>
        ))}
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        {user.isAdmin && <Pill bg={C.teal} color="#fff">Admin</Pill>}
        <span style={{ ...dm(12,500), color:"rgba(255,255,255,0.6)" }}>{user.name}</span>
        <button onClick={onLogout} style={{ ...dm(11), color:"rgba(255,255,255,0.4)", background:"none", border:"1px solid rgba(255,255,255,0.12)", borderRadius:6, padding:"4px 10px", cursor:"pointer" }}>Sign out</button>
      </div>
    </div>
  );
}

// ── PAGE HEADER ───────────────────────────────────────────────────────────────
function PageHeader({ title, sub }) {
  return (
    <div style={{ background:C.white, borderBottom:`1px solid ${C.line}`, padding:"16px 28px 14px" }}>
      <h2 style={{ ...dm(22,700), color:C.navy }}>{title}</h2>
      <p style={{ ...dm(12), color:C.muted, marginTop:3 }}>{sub}</p>
    </div>
  );
}

// ── PROJECTS VIEW ─────────────────────────────────────────────────────────────
function ProjectsView({ assets, usageMap, onToggleUse, onOutcomeChange, onLinkChange, isAdmin }) {
  const activeAssets = assets.filter(a => !a.retired);
  const [project, setProject]   = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [activeStage, setActiveStage] = useState("presales");
  const [recent, setRecent]     = useState([]);

  useEffect(() => { setRecent(loadData("claid:recent", [])); }, []);

  function confirm() {
    if (!project.trim()) return;
    const upd = [project.trim(), ...recent.filter(p=>p!==project.trim())].slice(0,8);
    setRecent(upd); saveData("claid:recent", upd);
    setConfirmed(true); setActiveStage("presales");
  }

  const stageAssets = activeAssets.filter(a => a.stage===activeStage);
  const usedInStage = stageAssets.filter(a => usageMap[`${project}:${a.id}`]?.inUse).length;

  if (!confirmed) return (
    <div style={{ maxWidth:500, margin:"60px auto", padding:"0 20px" }}>
      <div style={{ ...dm(20,700), color:C.navy, marginBottom:6 }}>Select a Project</div>
      <div style={{ ...dm(13), color:C.muted, marginBottom:28 }}>Type the project name you are working on today.</div>
      <div style={{ background:C.white, borderRadius:12, padding:26, border:`1px solid ${C.line}` }}>
        <Field label="Project Name" style={{ marginBottom:16 }}>
          <Inp value={project} onChange={setProject} placeholder="e.g. Meridian Financial" style={{ fontSize:14 }} />
        </Field>
        {recent.length > 0 && (
          <div style={{ marginBottom:20 }}>
            <div style={{ ...dm(11,600), color:C.muted, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:10 }}>Recent</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
              {recent.map(p=>(
                <button key={p} onClick={()=>setProject(p)} style={{ ...dm(12,500), padding:"5px 13px", borderRadius:20, background:project===p?C.tealXL:C.surface, color:project===p?C.teal:C.slate, border:`1px solid ${project===p?C.teal:C.line}`, cursor:"pointer" }}>{p}</button>
              ))}
            </div>
          </div>
        )}
        <Btn onClick={confirm} style={{ width:"100%" }} disabled={!project.trim()}>Continue →</Btn>
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ background:C.navy, borderRadius:12, padding:"18px 24px", marginBottom:22, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div>
          <div style={{ ...dm(11,600), color:"rgba(255,255,255,0.4)", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:3 }}>Active Project</div>
          <div style={{ ...dm(20,700), color:"#fff" }}>{project}</div>
        </div>
        <Btn onClick={()=>{ setConfirmed(false); setProject(""); }} variant="muted" small>Change Project</Btn>
      </div>

      <div style={{ display:"flex", gap:0, background:C.white, borderRadius:9, padding:4, border:`1px solid ${C.line}`, width:"fit-content", marginBottom:20 }}>
        {STAGES.map(s => {
          const total = activeAssets.filter(a=>a.stage===s.id).length;
          const used  = activeAssets.filter(a=>a.stage===s.id&&usageMap[`${project}:${a.id}`]?.inUse).length;
          const isActive = s.id===activeStage;
          return (
            <button key={s.id} onClick={()=>setActiveStage(s.id)} style={{ ...dm(11,600), padding:"6px 13px", borderRadius:6, border:"none", background:isActive?C.teal:"transparent", color:isActive?"#fff":C.slate, display:"flex", alignItems:"center", gap:5, cursor:"pointer", transition:"all 0.15s" }}>
              <span style={{ ...dmm(10), color:isActive?"rgba(255,255,255,0.7)":C.muted }}>{s.short}</span>
              <span style={{ ...dm(10), color:isActive?"rgba(255,255,255,0.55)":C.muted }}>{used}/{total}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <div>
          <span style={{ ...dm(16,700), color:C.navy }}>{STAGES.find(s=>s.id===activeStage)?.label}</span>
          <span style={{ ...dm(12), color:C.muted, marginLeft:10 }}>{stageAssets.length} assets · {stageAssets.filter(a=>a.ai).length} AI · {usedInStage} in use</span>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:12 }}>
        {stageAssets.map(a => (
          <AssetCard key={a.id} asset={a} usage={usageMap[`${project}:${a.id}`]} isAdmin={isAdmin} projectContext
            onToggleUse={()=>onToggleUse(project,a.id)}
            onOutcomeChange={o=>onOutcomeChange(project,a.id,o)}
            onLinkChange={onLinkChange}
          />
        ))}
        {stageAssets.length === 0 && (
          <div style={{ gridColumn:"span 2", textAlign:"center", padding:"48px", ...dm(13), color:C.muted }}>No active assets for this stage.</div>
        )}
      </div>
    </div>
  );
}

// ── REGISTRY VIEW ─────────────────────────────────────────────────────────────
function RegistryView({ assets, usageMap, isAdmin, onLinkChange }) {
  const activeAssets = assets.filter(a => !a.retired);
  const [stageF,  setStageF]  = useState("all");
  const [aiF,     setAiF]     = useState("all");
  const [statusF, setStatusF] = useState("all");
  const [search,  setSearch]  = useState("");

  const filtered = activeAssets.filter(a => {
    if (stageF!=="all" && a.stage!==stageF) return false;
    if (aiF==="ai" && !a.ai) return false;
    if (aiF==="manual" && a.ai) return false;
    if (statusF!=="all" && a.status!==statusF) return false;
    if (search && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  function util(id) { return Object.keys(usageMap).filter(k=>k.endsWith(`:${id}`)&&usageMap[k]?.inUse).length; }

  const selS = { ...dm(12), padding:"7px 11px", borderRadius:7, border:`1px solid ${C.line}`, color:C.navy, background:C.white, appearance:"none", outline:"none" };

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:26 }}>
        <StatCard label="Total Assets"  value={activeAssets.length}                              accent={C.teal}    />
        <StatCard label="AI-Powered"    value={activeAssets.filter(a=>a.ai).length}              accent={C.tealMid} />
        <StatCard label="Drive Linked"  value={activeAssets.filter(a=>a.assetUrl||a.guideUrl||a.otherUrl).length} accent={C.green} />
        <StatCard label="In Draft"      value={activeAssets.filter(a=>a.status==="draft").length} accent={C.amber}  />
      </div>

      <div style={{ display:"flex", gap:10, marginBottom:20, flexWrap:"wrap", alignItems:"center" }}>
        <div style={{ position:"relative" }}>
          <svg style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:C.muted, pointerEvents:"none" }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search assets…" style={{ ...dm(12), padding:"7px 12px 7px 30px", borderRadius:7, border:`1px solid ${C.line}`, color:C.navy, width:200, outline:"none" }} />
        </div>
        <select style={selS} value={stageF} onChange={e=>setStageF(e.target.value)}>
          <option value="all">All Stages</option>
          {STAGES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select style={selS} value={aiF} onChange={e=>setAiF(e.target.value)}>
          <option value="all">AI + Manual</option>
          <option value="ai">AI-Powered</option>
          <option value="manual">Manual</option>
        </select>
        <select style={selS} value={statusF} onChange={e=>setStatusF(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="ready">Ready</option>
          <option value="in-use">In Use</option>
          <option value="draft">Draft</option>
        </select>
        <span style={{ ...dm(12), color:C.muted }}>{filtered.length} results</span>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12 }}>
        {filtered.map(a => {
          const u = util(a.id);
          return (
            <div key={a.id} style={{ position:"relative" }}>
              {u>0 && <div style={{ position:"absolute", top:-7, right:-7, zIndex:2, background:C.teal, color:"#fff", borderRadius:"50%", width:20, height:20, display:"flex", alignItems:"center", justifyContent:"center", ...dmm(10), boxShadow:`0 0 0 2px ${C.white}` }}>{u}</div>}
              <AssetCard asset={a} isAdmin={isAdmin} onLinkChange={onLinkChange} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── ANALYTICS VIEW ────────────────────────────────────────────────────────────
function AnalyticsView({ assets, usageMap }) {
  const activeAssets = assets.filter(a=>!a.retired);
  const projects = [...new Set(Object.keys(usageMap).map(k=>k.split(":").slice(0,-1).join(":")))].filter(Boolean);

  const assetUtil = activeAssets.map(a=>({ ...a, usedBy:projects.filter(p=>usageMap[`${p}:${a.id}`]?.inUse).length })).sort((a,b)=>b.usedBy-a.usedBy);
  const neverUsed = assetUtil.filter(a=>a.usedBy===0);
  const projectCov = projects.map(p=>{ const used=activeAssets.filter(a=>usageMap[`${p}:${a.id}`]?.inUse).length; return { name:p, used, total:activeAssets.length, pct:Math.round((used/activeAssets.length)*100) }; }).sort((a,b)=>b.used-a.used);
  const stageUtil = STAGES.map(s=>{ const sa=activeAssets.filter(a=>a.stage===s.id); const ut=projects.reduce((acc,p)=>acc+sa.filter(a=>usageMap[`${p}:${a.id}`]?.inUse).length,0); const pos=sa.length*Math.max(projects.length,1); return {...s,pct:Math.round((ut/pos)*100)||0}; });

  if (projects.length===0) return (
    <div style={{ textAlign:"center", padding:"80px 20px" }}>
      <div style={{ ...dm(18,700), color:C.navy, marginBottom:8 }}>No data yet</div>
      <div style={{ ...dm(13), color:C.muted }}>Start using assets on projects and analytics will appear here.</div>
    </div>
  );

  const Bar = ({ pct, color=C.teal }) => (
    <div style={{ height:4, background:C.surface, borderRadius:2, overflow:"hidden" }}>
      <div style={{ height:4, background:color, borderRadius:2, width:`${pct}%`, transition:"width 0.5s ease" }} />
    </div>
  );

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:24 }}>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14 }}>
        <StatCard label="Projects Tracked"  value={projects.length}                                              accent={C.teal}    />
        <StatCard label="Total Asset Uses"  value={Object.values(usageMap).filter(v=>v?.inUse).length}           accent={C.tealMid} />
        <StatCard label="Assets Never Used" value={neverUsed.length}                                             accent={C.amber}   />
        <StatCard label="Most Used Stage"   value={[...stageUtil].sort((a,b)=>b.pct-a.pct)[0]?.short||"—"}      accent={C.green}   />
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
        {[
          { title:"Top Assets by Usage", sub:"How many projects are using each asset",
            content: assetUtil.filter(a=>a.usedBy>0).slice(0,8).map(a=>(
              <div key={a.id} style={{ display:"flex", flexDirection:"column", gap:4 }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ ...dm(12,500), color:C.navy, flex:1, paddingRight:10, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.name}</span>
                  <span style={{ ...dmm(11), color:C.teal, flexShrink:0 }}>{a.usedBy}p</span>
                </div>
                <Bar pct={(a.usedBy/Math.max(projects.length,1))*100} />
              </div>
            ))
          },
          { title:"Project Asset Coverage", sub:"How many assets each project has activated",
            content: projectCov.map(p=>(
              <div key={p.name} style={{ display:"flex", flexDirection:"column", gap:4 }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ ...dm(12,500), color:C.navy, flex:1, paddingRight:10, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{p.name}</span>
                  <span style={{ ...dmm(11), color:C.teal, flexShrink:0 }}>{p.used}/{p.total}</span>
                </div>
                <Bar pct={p.pct} color={p.pct>60?C.teal:p.pct>30?C.tealMid:C.tealLight} />
              </div>
            ))
          },
          { title:"Stage Utilisation", sub:"How active is each stage across all projects",
            content: stageUtil.map(s=>(
              <div key={s.id} style={{ display:"flex", flexDirection:"column", gap:4 }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ ...dm(12,500), color:C.navy }}>{s.label}</span>
                  <span style={{ ...dmm(11), color:C.teal }}>{s.pct}%</span>
                </div>
                <Bar pct={s.pct} />
              </div>
            ))
          },
          { title:"Assets Never Used", sub:`${neverUsed.length} asset${neverUsed.length!==1?"s":""} not yet activated`,
            content: neverUsed.length===0
              ? [<div key="ok" style={{ ...dm(12), color:C.green, textAlign:"center", padding:"20px 0" }}>✓ All assets have been used on at least one project.</div>]
              : neverUsed.map(a=>(
                <div key={a.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"7px 10px", background:C.surface, borderRadius:7 }}>
                  <span style={{ ...dm(12,500), color:C.navy, flex:1, paddingRight:8, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.name}</span>
                  <div style={{ display:"flex", gap:4, flexShrink:0 }}>
                    {a.ai && <Pill bg={C.tealXL} color={C.teal}>AI</Pill>}
                    <Pill bg={C.surface} color={C.muted}>{STAGES.find(s=>s.id===a.stage)?.short}</Pill>
                  </div>
                </div>
              ))
          },
        ].map(panel => (
          <div key={panel.title} style={{ background:C.white, borderRadius:12, padding:"22px 24px", border:`1px solid ${C.line}` }}>
            <div style={{ ...dm(15,700), color:C.navy, marginBottom:3 }}>{panel.title}</div>
            <div style={{ ...dm(12), color:C.muted, marginBottom:18 }}>{panel.sub}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:10, maxHeight:300, overflowY:"auto" }}>
              {panel.content}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── ASSET MANAGEMENT VIEW ────────────────────────────────────────────────────
function ManageView({ assets, onAdd, onEdit, onRetire, onRestore, onDelete }) {
  const [search,      setSearch]    = useState("");
  const [showRetired, setShowRetired] = useState(false);
  const [modal,       setModal]     = useState(null); // null | "add" | asset obj
  const [confirmDel,  setConfirmDel] = useState(null);

  const visible = assets.filter(a => {
    if (!showRetired && a.retired) return false;
    if (showRetired && !a.retired) return false;
    if (search && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:26 }}>
        <StatCard label="Total Assets"   value={assets.length}                      accent={C.teal}  />
        <StatCard label="Active"         value={assets.filter(a=>!a.retired).length} accent={C.green} />
        <StatCard label="Retired"        value={assets.filter(a=>a.retired).length}  accent={C.amber} />
        <StatCard label="AI-Powered"     value={assets.filter(a=>a.ai&&!a.retired).length} accent={C.tealMid} />
      </div>

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          <div style={{ position:"relative" }}>
            <svg style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:C.muted, pointerEvents:"none" }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" style={{ ...dm(12), padding:"7px 12px 7px 30px", borderRadius:7, border:`1px solid ${C.line}`, color:C.navy, width:200, outline:"none" }} />
          </div>
          <div style={{ display:"flex", gap:2, background:C.white, borderRadius:8, padding:3, border:`1px solid ${C.line}` }}>
            {[{v:false,l:"Active"},{v:true,l:"Retired"}].map(opt=>(
              <button key={String(opt.v)} onClick={()=>setShowRetired(opt.v)} style={{ ...dm(11,600), padding:"5px 13px", borderRadius:6, border:"none", background:showRetired===opt.v?C.navy:"transparent", color:showRetired===opt.v?"#fff":C.muted, cursor:"pointer", transition:"all 0.15s" }}>{opt.l}</button>
            ))}
          </div>
          <span style={{ ...dm(12), color:C.muted }}>{visible.length} assets</span>
        </div>
        <Btn onClick={()=>setModal("add")} variant="primary">+ New Asset</Btn>
      </div>

      {/* Table */}
      <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.line}`, overflow:"hidden" }}>
        <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 80px 130px", background:C.navy, padding:"10px 18px", gap:10 }}>
          {["Asset Name","Stage","Type","Status","AI","Actions"].map(h=>(
            <div key={h} style={{ ...dm(11,600), color:"rgba(255,255,255,0.55)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{h}</div>
          ))}
        </div>
        {visible.length === 0 && (
          <div style={{ textAlign:"center", padding:"40px", ...dm(13), color:C.muted }}>No assets found.</div>
        )}
        {visible.map((a, i) => (
          <div key={a.id} style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 80px 130px", padding:"12px 18px", gap:10, alignItems:"center", borderTop: i===0?"none":`1px solid ${C.line}`, background: a.retired ? "#FFFBEB" : C.white }}>
            <div>
              <div style={{ ...dm(13,600), color: a.retired ? C.muted : C.navy }}>{a.name}</div>
              {a.pocName && <div style={{ ...dm(11), color:C.muted, marginTop:2 }}>{a.pocName}</div>}
            </div>
            <div style={{ ...dm(12), color:C.slate }}>{STAGES.find(s=>s.id===a.stage)?.label}</div>
            <div style={{ ...dmm(10), color:C.muted, letterSpacing:"0.03em" }}>{a.type.toUpperCase()}</div>
            <div>
              {(() => {
                const ss = { "ready":{bg:C.tealXL,color:C.teal}, "in-use":{bg:C.teal,color:"#fff"}, "draft":{bg:C.surface,color:C.muted} }[a.status]||{bg:C.surface,color:C.muted};
                return <Pill bg={ss.bg} color={ss.color}>{a.status}</Pill>;
              })()}
            </div>
            <div>{a.ai && <Pill bg={C.tealXL} color={C.teal}>AI</Pill>}</div>
            <div style={{ display:"flex", gap:6 }}>
              {!a.retired ? (
                <>
                  <button onClick={()=>setModal(a)} style={{ ...dm(11,600), padding:"4px 10px", borderRadius:6, background:C.surface, color:C.slate, border:`1px solid ${C.line}`, cursor:"pointer" }}>Edit</button>
                  <button onClick={()=>onRetire(a.id)} style={{ ...dm(11,600), padding:"4px 10px", borderRadius:6, background:"#FFFBEB", color:"#92400E", border:"1px solid #FDE68A", cursor:"pointer" }}>Retire</button>
                </>
              ) : (
                <>
                  <button onClick={()=>onRestore(a.id)} style={{ ...dm(11,600), padding:"4px 10px", borderRadius:6, background:C.tealXL, color:C.teal, border:`1px solid ${C.tealLight}`, cursor:"pointer" }}>Restore</button>
                  <button onClick={()=>setConfirmDel(a)} style={{ ...dm(11,600), padding:"4px 10px", borderRadius:6, background:C.redLight, color:"#991B1B", border:"1px solid #FECACA", cursor:"pointer" }}>Delete</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit modal */}
      {modal && <AssetFormModal asset={modal==="add"?null:modal} onSave={a=>{ modal==="add"?onAdd(a):onEdit(a); setModal(null); }} onClose={()=>setModal(null)} />}

      {/* Delete confirm */}
      {confirmDel && (
        <div style={{ position:"fixed", inset:0, background:"rgba(12,31,44,0.55)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center" }}
          onClick={e=>e.target===e.currentTarget&&setConfirmDel(null)}>
          <div style={{ background:C.white, borderRadius:14, padding:28, maxWidth:420, width:"90%", boxShadow:"0 24px 60px rgba(0,0,0,0.2)" }}>
            <div style={{ ...dm(18,700), color:C.navy, marginBottom:8 }}>Delete Asset?</div>
            <div style={{ ...dm(13), color:C.slate, marginBottom:24, lineHeight:1.6 }}>
              <strong>{confirmDel.name}</strong> will be permanently deleted. This cannot be undone.
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <Btn onClick={()=>setConfirmDel(null)} variant="muted">Cancel</Btn>
              <Btn onClick={()=>{ onDelete(confirmDel.id); setConfirmDel(null); }} variant="danger">Delete Permanently</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── ROOT ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [user,    setUser]   = useState(null);
  const [assets,  setAssets] = useState([]);
  const [usageMap,setUsage]  = useState({});
  const [loaded,  setLoaded] = useState(false);
  const [nav,     setNav]    = useState("projects");

  useEffect(()=>{
    (async()=>{
      setAssets(loadData("claid:assets", SEED_ASSETS));
      setUsage(loadData("claid:usage", {}));
      setLoaded(true);
    })();
  },[]);

  useEffect(()=>{ if(loaded) saveData("claid:assets", assets);   },[assets,  loaded]);
  useEffect(()=>{ if(loaded) saveData("claid:usage",  usageMap); },[usageMap,loaded]);

  const toggleUse  = (p,aid) => { const k=`${p}:${aid}`; setUsage(m=>({...m,[k]:{...m[k],inUse:!m[k]?.inUse}})); };
  const setOutcome = (p,aid,o) => { const k=`${p}:${aid}`; setUsage(m=>({...m,[k]:{...m[k],outcome:o}})); };
  const setLink    = (aid,field,url) => setAssets(as=>as.map(a=>a.id===aid?{...a,[field]:url}:a));

  const addAsset     = a  => setAssets(as=>[...as, a]);
  const editAsset    = a  => setAssets(as=>as.map(x=>x.id===a.id?a:x));
  const retireAsset  = id => setAssets(as=>as.map(a=>a.id===id?{...a,retired:true}:a));
  const restoreAsset = id => setAssets(as=>as.map(a=>a.id===id?{...a,retired:false}:a));
  const deleteAsset  = id => setAssets(as=>as.filter(a=>a.id!==id));

  const PAGE = {
    projects:  { title:"Projects",         sub:"Select a project and browse delivery assets by stage" },
    registry:  { title:"Asset Registry",   sub:`${assets.filter(a=>!a.retired).length} active assets across 6 delivery stages` },
    analytics: { title:"Analytics",        sub:"Asset usage across all projects"                      },
    manage:    { title:"Asset Management", sub:"Add, edit, retire and manage delivery assets"          },
  };

  if (!loaded) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:C.surface }}>
      <div style={{ ...dm(13,600), color:C.muted, letterSpacing:"0.1em", textTransform:"uppercase" }}>Loading…</div>
    </div>
  );

  if (!user) return <LoginScreen onLogin={setUser} />;

  const p = PAGE[nav];

  return (
    <div style={{ minHeight:"100vh", background:C.surface }}>
      <style>{FONTS}</style>
      <Topbar user={user} nav={nav} setNav={setNav} onLogout={()=>setUser(null)} />
      <PageHeader title={p.title} sub={p.sub} />
      <div style={{ padding:"26px 28px", maxWidth:1120, margin:"0 auto" }}>
        {nav==="projects"  && <ProjectsView assets={assets} usageMap={usageMap} isAdmin={user.isAdmin} onToggleUse={toggleUse} onOutcomeChange={setOutcome} onLinkChange={setLink} />}
        {nav==="registry"  && <RegistryView  assets={assets} usageMap={usageMap} isAdmin={user.isAdmin} onLinkChange={setLink} />}
        {nav==="analytics" && <AnalyticsView assets={assets} usageMap={usageMap} />}
        {nav==="manage"    && user.isAdmin && <ManageView assets={assets} onAdd={addAsset} onEdit={editAsset} onRetire={retireAsset} onRestore={restoreAsset} onDelete={deleteAsset} />}
      </div>
    </div>
  );
}
