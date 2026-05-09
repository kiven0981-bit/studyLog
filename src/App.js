import { useState, useEffect } from "react";
import { supabase } from './supabase';

const DAYS = ["월","화","수","목","금","토","일"];
const MOODS = ["😊","😤","😅","🤔","😴","🔥"];
const COLORS = ["#4ADE80","#60A5FA","#F472B6","#FBBF24","#A78BFA","#FB923C"];
const MOOD_LABEL = {"😊":"좋음","😤":"집중","😅":"힘듦","🤔":"고민","😴":"피곤","🔥":"열정"};

const inputStyle = {
  width:"100%",
  background:"#1e293b",
  border:"1px solid #334155",
  borderRadius:8,
  padding:"9px 11px",
  color:"#e2e8f0",
  fontSize:13,
  outline:"none",
  boxSizing:"border-box",
  fontFamily:"inherit"
};
const labelStyle = { fontSize:10, color:"#64748b" };

function getWeeks(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const day = start.getDay();
  start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
  const weeks = [];
  let cursor = new Date(start), weekNum = 1;
  while (cursor <= end) {
    const s = new Date(cursor), e2 = new Date(cursor);
    e2.setDate(e2.getDate() + 6);
    weeks.push({ weekNum, start: s.toISOString().split("T")[0], end: e2.toISOString().split("T")[0] });
    cursor.setDate(cursor.getDate() + 7);
    weekNum++;
  }
  return weeks;
}

function getWeekDates(weekStart) {
  return Array.from({length:7}, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });
}

function fmt(d) {
  const x = new Date(d);
  return `${x.getMonth()+1}/${x.getDate()}`;
}

function getDaysLeft(e) {
  return Math.ceil((new Date(e) - new Date()) / 86400000);
}

function getWeeklyProgress(weeklyPlans) {
  const all = Object.values(weeklyPlans).flatMap(w => Object.values(w)).filter(d => d.plan);
  return all.length ? Math.round(all.filter(d => d.done).length / all.length * 100) : 0;
}

function getTodayWeekStart() {
  const t = new Date(), day = t.getDay();
  t.setDate(t.getDate() - (day === 0 ? 6 : day - 1));
  return t.toISOString().split("T")[0];
}

function Progress({ value, color }) {
  return (
    <div style={{background:"#1e293b", borderRadius:99, height:5, overflow:"hidden"}}>
      <div style={{width:`${value}%`, height:"100%", background:color||"#4ADE80", borderRadius:99, transition:"width 0.6s ease"}}/>
    </div>
  );
}

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAuth() {
    setLoading(true);
    setError("");
    const { error: err } = isSignup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (err) setError(err.message);
    setLoading(false);
  }

  return (
    <div style={{maxWidth:430, margin:"0 auto", minHeight:"100vh", background:"#0a0f1e", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"0 24px"}}>
      <div style={{width:"100%"}}>
        <div style={{textAlign:"center", marginBottom:36}}>
          <div style={{display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginBottom:8}}>
            <div style={{width:8, height:8, borderRadius:"50%", background:"#4ADE80"}}/>
            <div style={{fontSize:26, fontWeight:800, color:"#fff", letterSpacing:"-0.5px"}}>StudyLog</div>
          </div>
          <div style={{fontSize:13, color:"#64748b"}}>나만의 학습 플래너</div>
        </div>
        <div style={{background:"#0d1526", border:"1px solid #1e293b", borderRadius:16, padding:24}}>
          <div style={{fontSize:16, fontWeight:700, marginBottom:20, color:"#fff"}}>{isSignup ? "회원가입" : "로그인"}</div>
          <div style={{display:"flex", flexDirection:"column", gap:12}}>
            <input
              placeholder="이메일" value={email} onChange={e => setEmail(e.target.value)} type="email"
              style={{width:"100%", background:"#1e293b", border:"1px solid #334155", borderRadius:8, padding:"12px", color:"#e2e8f0", fontSize:13, outline:"none", boxSizing:"border-box"}}
            />
            <input
              placeholder="비밀번호 (6자리 이상)" value={password} onChange={e => setPassword(e.target.value)} type="password"
              style={{width:"100%", background:"#1e293b", border:"1px solid #334155", borderRadius:8, padding:"12px", color:"#e2e8f0", fontSize:13, outline:"none", boxSizing:"border-box"}}
            />
            {error && <div style={{fontSize:12, color:"#F87171", padding:"8px 12px", background:"#2d1515", borderRadius:8}}>{error}</div>}
            <button onClick={handleAuth} disabled={loading}
              style={{background:"#4ADE80", color:"#0a0f1e", border:"none", borderRadius:10, padding:"13px", fontWeight:700, fontSize:14, cursor:"pointer", marginTop:4}}>
              {loading ? "처리 중…" : (isSignup ? "가입하기" : "로그인")}
            </button>
          </div>
          <button onClick={() => { setIsSignup(!isSignup); setError(""); }}
            style={{width:"100%", background:"transparent", border:"none", color:"#64748b", fontSize:12, marginTop:16, cursor:"pointer"}}>
            {isSignup ? "이미 계정이 있어요 → 로그인" : "계정이 없어요 → 회원가입"}
          </button>
        </div>
      </div>
    </div>
  );
}

function WeeklyCalendar({ goal, goals, setGoals }) {
  const weeks = getWeeks(goal.startDate, goal.endDate);
  const todayWS = getTodayWeekStart();
  const defW = weeks.find(w => w.start === todayWS)?.start || weeks[0]?.start;
  const [selWeek, setSelWeek] = useState(defW);
  const [editCell, setEditCell] = useState(null);
  const [editVal, setEditVal] = useState("");
  const weekDates = selWeek ? getWeekDates(selWeek) : [];
  const weekPlans = (goal.weeklyPlans || {})[selWeek] || {};
  const today = new Date().toISOString().split("T")[0];

  async function savePlan(date, val) {
    const up = { ...goal.weeklyPlans, [selWeek]: { ...weekPlans, [date]: { plan: val, done: weekPlans[date]?.done || false } } };
    setGoals(goals.map(g => g.id === goal.id ? { ...g, weeklyPlans: up } : g));
    await supabase.from("projects").update({ weekly_plans: up }).eq("id", goal.id);
  }

  async function toggleDone(date) {
    const up = { ...goal.weeklyPlans, [selWeek]: { ...weekPlans, [date]: { ...weekPlans[date], done: !weekPlans[date]?.done } } };
    setGoals(goals.map(g => g.id === goal.id ? { ...g, weeklyPlans: up } : g));
    await supabase.from("projects").update({ weekly_plans: up }).eq("id", goal.id);
  }

  function initWeek(ws) {
    if (goal.weeklyPlans?.[ws]) return;
    const blank = {};
    getWeekDates(ws).forEach(d => { blank[d] = { plan: "", done: false }; });
    const up = { ...goal.weeklyPlans, [ws]: blank };
    setGoals(goals.map(g => g.id === goal.id ? { ...g, weeklyPlans: up } : g));
    supabase.from("projects").update({ weekly_plans: up }).eq("id", goal.id);
  }

  return (
    <div style={{borderTop:"1px solid #1e293b", padding:"16px"}}>
      <div style={{display:"flex", gap:6, marginBottom:14, overflowX:"auto", paddingBottom:4}}>
        {weeks.map(w => {
          const active = selWeek === w.start;
          const isCurrent = w.start === todayWS;
          return (
            <button key={w.start} onClick={() => { setSelWeek(w.start); initWeek(w.start); }} style={{
              flexShrink:0, padding:"5px 10px", borderRadius:16, border:"none", cursor:"pointer", fontSize:11,
              background: active ? goal.color : "#111827",
              color: active ? "#0a0f1e" : isCurrent ? "#e2e8f0" : "#475569",
              fontWeight: active ? 700 : 400,
              outline: isCurrent && !active ? `1px dashed ${goal.color}66` : "none",
              outlineOffset: 2,
            }}>
              {w.weekNum}주 {fmt(w.start)}~{fmt(w.end)}{isCurrent ? " ●" : ""}
            </button>
          );
        })}
      </div>
      <div style={{display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4}}>
        {weekDates.map((date, i) => {
          const cell = weekPlans[date] || { plan: "", done: false };
          const isEdit = editCell === date;
          const isToday = date === today;
          const isPast = date < today;
          return (
            <div key={date} style={{
              background: cell.done ? `${goal.color}18` : isToday ? "#0f172a" : "#111827",
              border: `1px solid ${isToday ? goal.color : cell.done ? goal.color+"44" : "#1e293b"}`,
              borderRadius: 8, padding:"7px 5px", minHeight:90,
              display:"flex", flexDirection:"column", gap:4,
              opacity: isPast && !cell.plan ? 0.4 : 1,
            }}>
              <div style={{display:"flex", flexDirection:"column", alignItems:"center", gap:1}}>
                <span style={{fontSize:10, fontWeight:700, color: isToday ? goal.color : i >= 5 ? "#F472B6" : "#64748b"}}>{DAYS[i]}</span>
                <span style={{fontSize:9, color:"#334155"}}>{fmt(date)}</span>
              </div>
              {isEdit ? (
                <textarea
                  autoFocus value={editVal}
                  onChange={e => setEditVal(e.target.value)}
                  onBlur={async () => { await savePlan(date, editVal); setEditCell(null); }}
                  onKeyDown={e => { if (e.key === "Escape") setEditCell(null); }}
                  style={{flex:1, background:"#1e293b", border:"none", borderRadius:4, color:"#e2e8f0", fontSize:9, padding:"4px", resize:"none", outline:"none", fontFamily:"inherit", lineHeight:1.4}}
                  placeholder="계획 입력"
                />
              ) : (
                <div onClick={() => { setEditCell(date); setEditVal(cell.plan); }} style={{
                  flex:1, fontSize:9, color: cell.plan ? "#cbd5e1" : "#2d3f55", lineHeight:1.5, cursor:"text",
                  fontStyle: cell.plan ? "normal" : "italic", wordBreak:"break-all",
                }}>
                  {cell.plan || "•"}
                </div>
              )}
              {cell.plan && (
                <div onClick={() => toggleDone(date)} style={{display:"flex", alignItems:"center", gap:2, cursor:"pointer"}}>
                  <div style={{width:10, height:10, borderRadius:2, flexShrink:0, border:`1.5px solid ${cell.done ? goal.color : "#334155"}`, background: cell.done ? goal.color : "transparent", display:"flex", alignItems:"center", justifyContent:"center"}}>
                    {cell.done && <span style={{fontSize:6, color:"#0a0f1e", fontWeight:900}}>✓</span>}
                  </div>
                  <span style={{fontSize:8, color: cell.done ? goal.color : "#475569"}}>{cell.done ? "완료" : "미완"}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ManageModal({ goal, goals, setGoals, onClose, journals, setJournals }) {
  const [tab, setTab] = useState("info");
  const [editTitle, setEditTitle] = useState(goal.title);
  const [editSubject, setEditSubject] = useState(goal.subject);
  const [editEnd, setEditEnd] = useState(goal.endDate);
  const [editColor, setEditColor] = useState(goal.color);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const prog = getWeeklyProgress(goal.weeklyPlans);
  const totalDays = Object.values(goal.weeklyPlans).flatMap(w => Object.values(w)).filter(d => d.plan).length;
  const doneDays = Object.values(goal.weeklyPlans).flatMap(w => Object.values(w)).filter(d => d.done).length;
  const daysLeft = getDaysLeft(goal.endDate);

  async function saveInfo() {
    const updates = { title: editTitle, subject: editSubject, end_date: editEnd, color: editColor };
    setGoals(goals.map(g => g.id === goal.id ? { ...g, title: editTitle, subject: editSubject, endDate: editEnd, color: editColor } : g));
    await supabase.from("projects").update(updates).eq("id", goal.id);
    onClose();
  }

  async function deleteProject() {
    setGoals(goals.filter(g => g.id !== goal.id));
    setJournals(journals.filter(j => j.goalId !== goal.id));
    await supabase.from("projects").delete().eq("id", goal.id);
    onClose();
  }

  async function togglePin() {
    const pinned = !goal.pinned;
    setGoals(goals.map(g => g.id === goal.id ? { ...g, pinned } : g));
    await supabase.from("projects").update({ pinned }).eq("id", goal.id);
    onClose();
  }

  async function resetProgress() {
    const reset = {};
    Object.entries(goal.weeklyPlans).forEach(([ws, days]) => {
      reset[ws] = {};
      Object.entries(days).forEach(([d, v]) => { reset[ws][d] = { ...v, done: false }; });
    });
    setGoals(goals.map(g => g.id === goal.id ? { ...g, weeklyPlans: reset } : g));
    await supabase.from("projects").update({ weekly_plans: reset }).eq("id", goal.id);
    onClose();
  }

  return (
    <div style={{position:"fixed", inset:0, zIndex:50, display:"flex", alignItems:"flex-end"}}>
      <div onClick={onClose} style={{position:"absolute", inset:0, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(4px)"}}/>
      <div style={{position:"relative", width:"100%", background:"#0d1526", borderRadius:"20px 20px 0 0", border:"1px solid #1e293b", borderBottom:"none", padding:"0 0 32px", maxHeight:"90vh", overflowY:"auto", zIndex:51}}>
        <div style={{display:"flex", justifyContent:"center", padding:"12px 0 0"}}>
          <div style={{width:36, height:4, background:"#334155", borderRadius:99}}/>
        </div>
        <div style={{padding:"12px 20px 0", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
          <div>
            <div style={{fontSize:16, fontWeight:800, color:"#fff"}}>{goal.title}</div>
            <div style={{fontSize:12, color:"#64748b"}}>{goal.subject}</div>
          </div>
          <button onClick={onClose} style={{background:"#1e293b", border:"none", borderRadius:8, width:32, height:32, cursor:"pointer", color:"#94a3b8", fontSize:16, display:"flex", alignItems:"center", justifyContent:"center"}}>✕</button>
        </div>
        <div style={{display:"flex", margin:"16px 20px 0", background:"#111827", borderRadius:10, padding:3}}>
          {[["info","정보 편집"],["stats","통계"],["danger","관리"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{flex:1, padding:"8px 0", border:"none", borderRadius:8, cursor:"pointer", fontSize:12, fontWeight: tab===id ? 700 : 400, background: tab===id ? "#1e293b" : "transparent", color: tab===id ? "#fff" : "#64748b"}}>{label}</button>
          ))}
        </div>
        <div style={{padding:"16px 20px 0"}}>
          {tab === "info" && (
            <div style={{display:"flex", flexDirection:"column", gap:12}}>
              <div><div style={labelStyle}>프로젝트 이름</div><input value={editTitle} onChange={e => setEditTitle(e.target.value)} style={{...inputStyle, marginTop:4}}/></div>
              <div><div style={labelStyle}>과목 / 분야</div><input value={editSubject} onChange={e => setEditSubject(e.target.value)} style={{...inputStyle, marginTop:4}}/></div>
              <div><div style={labelStyle}>마감일 변경</div><input type="date" value={editEnd} onChange={e => setEditEnd(e.target.value)} style={{...inputStyle, marginTop:4}}/></div>
              <div>
                <div style={labelStyle}>색상</div>
                <div style={{display:"flex", gap:8, marginTop:6}}>
                  {COLORS.map(c => <div key={c} onClick={() => setEditColor(c)} style={{width:26, height:26, borderRadius:"50%", background:c, cursor:"pointer", border: editColor===c ? "2px solid #fff" : "2px solid transparent"}}/>)}
                </div>
              </div>
              <button onClick={saveInfo} style={{background:goal.color, color:"#0a0f1e", border:"none", borderRadius:10, padding:"13px", fontWeight:700, cursor:"pointer", fontSize:13, marginTop:4}}>변경사항 저장</button>
            </div>
          )}
          {tab === "stats" && (
            <div style={{display:"flex", flexDirection:"column", gap:12}}>
              <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:10}}>
                {[
                  {label:"전체 진행률", value:`${prog}%`, color:goal.color},
                  {label:"D-day", value: daysLeft>0 ? `D-${daysLeft}` : "마감", color: daysLeft<7 ? "#F472B6" : "#64748b"},
                  {label:"완료한 날", value:`${doneDays}일`, color:"#4ADE80"},
                  {label:"계획된 날", value:`${totalDays}일`, color:"#60A5FA"},
                  {label:"작성한 일지", value:`${journals.filter(j => j.goalId === goal.id).length}편`, color:"#F472B6"},
                  {label:"총 공부시간", value:`${journals.filter(j => j.goalId === goal.id).reduce((a,j) => a+j.duration, 0)}분`, color:"#FBBF24"},
                ].map(s => (
                  <div key={s.label} style={{background:"#111827", border:"1px solid #1e293b", borderRadius:12, padding:"14px 12px"}}>
                    <div style={{fontSize:10, color:"#64748b"}}>{s.label}</div>
                    <div style={{fontSize:22, fontWeight:800, color:s.color, marginTop:2}}>{s.value}</div>
                  </div>
                ))}
              </div>
              <div style={{background:"#111827", border:"1px solid #1e293b", borderRadius:12, padding:"14px"}}>
                <div style={{fontSize:11, color:"#64748b", marginBottom:8}}>전체 진행률</div>
                <Progress value={prog} color={goal.color}/>
                <div style={{fontSize:10, color:"#475569", marginTop:6, textAlign:"right"}}>{prog}% 완료</div>
              </div>
            </div>
          )}
          {tab === "danger" && (
            <div style={{display:"flex", flexDirection:"column", gap:10}}>
              <button onClick={togglePin} style={{width:"100%", border:"none", borderRadius:10, padding:"13px 16px", fontWeight:600, cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", background:"#1e293b", color:"#e2e8f0", gap:10}}>
                <span style={{fontSize:18}}>{goal.pinned ? "📌" : "📍"}</span>
                <div style={{textAlign:"left"}}>
                  <div style={{fontSize:14, fontWeight:600}}>{goal.pinned ? "고정 해제" : "대시보드 상단 고정"}</div>
                  <div style={{fontSize:11, color:"#64748b"}}>대시보드에서 항상 상단에 표시</div>
                </div>
              </button>
              <button onClick={resetProgress} style={{width:"100%", border:"none", borderRadius:10, padding:"13px 16px", fontWeight:600, cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", background:"#1e293b", color:"#e2e8f0", gap:10}}>
                <span style={{fontSize:18}}>🔄</span>
                <div style={{textAlign:"left"}}>
                  <div style={{fontSize:14, fontWeight:600}}>완료 현황 초기화</div>
                  <div style={{fontSize:11, color:"#64748b"}}>모든 완료 체크를 해제합니다</div>
                </div>
              </button>
              {!showDeleteConfirm ? (
                <button onClick={() => setShowDeleteConfirm(true)} style={{width:"100%", border:"1px solid #7f1d1d", borderRadius:10, padding:"13px 16px", fontWeight:600, cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", background:"#2d1515", color:"#F87171", gap:10}}>
                  <span style={{fontSize:18}}>🗑️</span>
                  <div style={{textAlign:"left"}}>
                    <div style={{fontSize:14, fontWeight:600}}>프로젝트 삭제</div>
                    <div style={{fontSize:11, color:"#ef4444aa"}}>관련 일지도 함께 삭제됩니다</div>
                  </div>
                </button>
              ) : (
                <div style={{background:"#2d1515", border:"1px solid #7f1d1d", borderRadius:12, padding:16}}>
                  <div style={{fontSize:13, color:"#F87171", fontWeight:700, marginBottom:4}}>정말 삭제할까요?</div>
                  <div style={{fontSize:12, color:"#ef4444aa", marginBottom:12}}>"{goal.title}"과 관련된 모든 일지가 삭제됩니다.</div>
                  <div style={{display:"flex", gap:8}}>
                    <button onClick={deleteProject} style={{flex:1, background:"#ef4444", color:"#fff", border:"none", borderRadius:8, padding:"10px", fontWeight:700, cursor:"pointer", fontSize:13}}>삭제하기</button>
                    <button onClick={() => setShowDeleteConfirm(false)} style={{flex:1, background:"#1e293b", color:"#94a3b8", border:"none", borderRadius:8, padding:"10px", cursor:"pointer", fontSize:13}}>취소</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function JournalBook({ goal, journals, setJournals, onClose }) {
  const entries = journals.filter(j => j.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date));
  const [selected, setSelected] = useState(null);
  const [showDelete, setShowDelete] = useState(null);

  async function deleteJournal(id) {
    setJournals(journals.filter(j => j.id !== id));
    await supabase.from("journals").delete().eq("id", id);
    setSelected(null);
    setShowDelete(null);
  }

  return (
    <div style={{position:"fixed", inset:0, zIndex:50, display:"flex", flexDirection:"column", background:"#0a0f1e"}}>
      <div style={{background:"#0d1526", borderBottom:"1px solid #1e293b", padding:"14px 20px", display:"flex", alignItems:"center", gap:12}}>
        <button onClick={selected ? () => setSelected(null) : onClose} style={{background:"transparent", border:"none", color:"#64748b", fontSize:22, cursor:"pointer", padding:"0 4px"}}>‹</button>
        <div style={{flex:1}}>
          <div style={{fontSize:15, fontWeight:800, color:"#fff"}}>{goal.title}</div>
          <div style={{fontSize:11, color:"#64748b"}}>{entries.length}개의 일지</div>
        </div>
        <div style={{width:10, height:10, borderRadius:"50%", background:goal.color}}/>
      </div>
      {selected ? (
        <div style={{flex:1, overflowY:"auto", padding:"24px 20px"}}>
          <div style={{background:"#0d1526", border:`1px solid ${goal.color}33`, borderRadius:16, overflow:"hidden"}}>
            <div style={{background:`${goal.color}18`, padding:"16px 20px", borderBottom:`1px solid ${goal.color}22`}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <div style={{fontSize:28}}>{selected.mood}</div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:11, color:goal.color, fontWeight:600}}>{selected.date}</div>
                  <div style={{fontSize:11, color:"#64748b"}}>{MOOD_LABEL[selected.mood]} · {selected.duration}분</div>
                </div>
              </div>
            </div>
            <div style={{padding:"20px"}}>
              <p style={{fontSize:15, color:"#e2e8f0", lineHeight:1.9, margin:0}}>{selected.content}</p>
            </div>
            <div style={{padding:"0 20px 20px"}}>
              {showDelete === selected.id ? (
                <div style={{background:"#2d1515", border:"1px solid #7f1d1d", borderRadius:10, padding:12}}>
                  <div style={{fontSize:12, color:"#F87171", marginBottom:8}}>이 일지를 삭제할까요?</div>
                  <div style={{display:"flex", gap:8}}>
                    <button onClick={() => deleteJournal(selected.id)} style={{flex:1, background:"#ef4444", color:"#fff", border:"none", borderRadius:8, padding:"8px", fontWeight:700, cursor:"pointer", fontSize:12}}>삭제</button>
                    <button onClick={() => setShowDelete(null)} style={{flex:1, background:"#1e293b", color:"#94a3b8", border:"none", borderRadius:8, padding:"8px", cursor:"pointer", fontSize:12}}>취소</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowDelete(selected.id)} style={{width:"100%", background:"transparent", border:"1px solid #2d1515", color:"#64748b", borderRadius:8, padding:"8px", cursor:"pointer", fontSize:12}}>🗑 일지 삭제</button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{flex:1, overflowY:"auto", padding:"16px"}}>
          {entries.length === 0 ? (
            <div style={{textAlign:"center", padding:"60px 20px", color:"#475569"}}>
              <div style={{fontSize:40, marginBottom:12}}>📓</div>
              <div style={{fontSize:14, fontWeight:600}}>아직 일지가 없어요</div>
              <div style={{fontSize:12, marginTop:4}}>Journal 탭에서 첫 일지를 작성해보세요</div>
            </div>
          ) : (
            <div style={{display:"flex", flexDirection:"column", gap:10}}>
              {entries.map((j, idx) => (
                <div key={j.id} onClick={() => setSelected(j)} style={{background:"#0d1526", border:"1px solid #1e293b", borderRadius:14, padding:"14px 16px", cursor:"pointer", display:"flex", gap:12, alignItems:"flex-start", borderLeft:`3px solid ${goal.color}`}}>
                  <div style={{fontSize:22, flexShrink:0}}>{j.mood}</div>
                  <div style={{flex:1, minWidth:0}}>
                    <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4}}>
                      <div style={{fontSize:11, color:goal.color, fontWeight:600}}>Day {entries.length - idx}</div>
                      <div style={{fontSize:10, color:"#475569"}}>{j.date} · {j.duration}분</div>
                    </div>
                    <p style={{fontSize:13, color:"#94a3b8", margin:0, lineHeight:1.5, overflow:"hidden", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical"}}>{j.content}</p>
                  </div>
                  <div style={{color:"#334155", fontSize:14, flexShrink:0}}>›</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState("dashboard");
  const [goals, setGoals] = useState([]);
  const [journals, setJournals] = useState([]);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [showNewJournal, setShowNewJournal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [manageGoal, setManageGoal] = useState(null);
  const [journalBook, setJournalBook] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);

  const [newGoal, setNewGoal] = useState({ title:"", subject:"", startDate:"", endDate:"", color:COLORS[0] });
  const [newJournal, setNewJournal] = useState({ goalId:"", mood:"😊", content:"", duration:"" });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    async function loadData() {
      setDataLoading(true);
      const { data: pData } = await supabase.from("projects").select("*").eq("user_id", user.id).order("created_at");
      const { data: jData } = await supabase.from("journals").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      if (pData) setGoals(pData.map(p => ({ id:p.id, title:p.title, subject:p.subject, startDate:p.start_date, endDate:p.end_date, color:p.color, pinned:p.pinned, weeklyPlans:p.weekly_plans||{} })));
      if (jData) setJournals(jData.map(j => ({ id:j.id, date:j.date, goalId:j.project_id, mood:j.mood, content:j.content, duration:j.duration })));
      setDataLoading(false);
    }
    loadData();
  }, [user]);

  async function addGoal() {
    if (!newGoal.title || !newGoal.startDate || !newGoal.endDate) return;
    const weeks = getWeeks(newGoal.startDate, newGoal.endDate);
    const weeklyPlans = {};
    weeks.forEach(w => {
      const blank = {};
      getWeekDates(w.start).forEach(d => { blank[d] = { plan:"", done:false }; });
      weeklyPlans[w.start] = blank;
    });
    const { data, error } = await supabase.from("projects").insert({
      user_id: user.id, title: newGoal.title, subject: newGoal.subject,
      start_date: newGoal.startDate, end_date: newGoal.endDate,
      color: newGoal.color, pinned: false, weekly_plans: weeklyPlans
    }).select().single();
    if (!error && data) {
      setGoals(prev => [...prev, { id:data.id, title:data.title, subject:data.subject, startDate:data.start_date, endDate:data.end_date, color:data.color, pinned:data.pinned, weeklyPlans:data.weekly_plans||{} }]);
    }
    setNewGoal({ title:"", subject:"", startDate:"", endDate:"", color:COLORS[0] });
    setShowNewGoal(false);
  }

  async function addJournal() {
    if (!newJournal.content || !newJournal.goalId) return;
    const today = new Date().toISOString().split("T")[0];
    const { data, error } = await supabase.from("journals").insert({
      user_id: user.id, project_id: newJournal.goalId,
      date: today, mood: newJournal.mood,
      content: newJournal.content, duration: Number(newJournal.duration) || 0
    }).select().single();
    if (!error && data) {
      setJournals(prev => [{ id:data.id, date:data.date, goalId:data.project_id, mood:data.mood, content:data.content, duration:data.duration }, ...prev]);
    }
    setNewJournal({ goalId:"", mood:"😊", content:"", duration:"" });
    setShowNewJournal(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setGoals([]);
    setJournals([]);
    setSidebarOpen(false);
  }

  const tabs = [
    { id:"dashboard", label:"Dashboard", icon:"◈" },
    { id:"goals", label:"Projects", icon:"◎" },
    { id:"journal", label:"Journal", icon:"✦" },
  ];

  const sortedGoals = [...goals].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const today = new Date().toISOString().split("T")[0];
  const todayWS = getTodayWeekStart();

  if (authLoading) return (
    <div style={{minHeight:"100vh", background:"#0a0f1e", display:"flex", alignItems:"center", justifyContent:"center", color:"#64748b", fontSize:14}}>
      로딩 중…
    </div>
  );
  if (!user) return <LoginPage />;
  if (journalBook) return <JournalBook goal={journalBook} journals={journals} setJournals={setJournals} onClose={() => setJournalBook(null)} />;

  return (
    <div style={{maxWidth:430, margin:"0 auto", minHeight:"100vh", background:"#0a0f1e", color:"#e2e8f0", fontFamily:"'DM Sans','Pretendard',sans-serif", display:"flex", flexDirection:"column", position:"relative"}}>
      <header style={{height:52, background:"#0d1526", borderBottom:"1px solid #1e293b", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 18px", flexShrink:0, position:"sticky", top:0, zIndex:10}}>
        <div style={{display:"flex", alignItems:"center", gap:8}}>
          <div style={{width:7, height:7, borderRadius:"50%", background:"#4ADE80"}}/>
          <span style={{fontSize:16, fontWeight:800, letterSpacing:"-0.5px", color:"#fff"}}>StudyLog</span>
        </div>
        <button onClick={() => setSidebarOpen(true)} style={{background:"transparent", border:"1px solid #1e293b", borderRadius:7, padding:"7px 9px", cursor:"pointer", display:"flex", flexDirection:"column", gap:3.5, alignItems:"center"}}>
          {[0,1,2].map(i => <div key={i} style={{width:16, height:2, background:"#94a3b8", borderRadius:2}}/>)}
        </button>
      </header>

      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} style={{position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:20, backdropFilter:"blur(3px)"}}/>}
      <aside style={{position:"fixed", top:0, right:0, bottom:0, width:220, background:"#0d1526", borderLeft:"1px solid #1e293b", padding:"24px 0", display:"flex", flexDirection:"column", gap:3, zIndex:30, transform: sidebarOpen ? "translateX(0)" : "translateX(100%)", transition:"transform 0.25s cubic-bezier(0.4,0,0.2,1)"}}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"0 18px 20px"}}>
          <span style={{fontSize:15, fontWeight:800, color:"#fff"}}>메뉴</span>
          <button onClick={() => setSidebarOpen(false)} style={{background:"#1e293b", border:"none", borderRadius:7, width:28, height:28, cursor:"pointer", color:"#94a3b8", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center"}}>✕</button>
        </div>
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setSidebarOpen(false); }} style={{display:"flex", alignItems:"center", gap:9, padding:"12px 18px", border:"none", cursor:"pointer", background: tab===t.id ? "#1e293b" : "transparent", color: tab===t.id ? "#fff" : "#64748b", fontSize:13, fontWeight: tab===t.id ? 700 : 400, textAlign:"left", borderLeft: tab===t.id ? "2px solid #4ADE80" : "2px solid transparent"}}>
            <span style={{fontSize:16}}>{t.icon}</span>{t.label}
          </button>
        ))}
        <div style={{padding:"18px", marginTop:"auto"}}>
          <div style={{fontSize:11, color:"#475569", marginBottom:8, wordBreak:"break-all"}}>{user.email}</div>
          <button onClick={handleLogout} style={{width:"100%", background:"#1e293b", border:"none", borderRadius:8, padding:"10px", color:"#94a3b8", fontSize:12, cursor:"pointer", fontWeight:600}}>로그아웃</button>
        </div>
      </aside>

      {manageGoal && (
        <ManageModal
          goal={manageGoal} goals={goals} setGoals={setGoals}
          journals={journals} setJournals={setJournals}
          onClose={() => setManageGoal(null)}
        />
      )}

      <main style={{flex:1, overflowY:"auto", paddingBottom:80}}>
        {dataLoading ? (
          <div style={{display:"flex", alignItems:"center", justifyContent:"center", padding:"60px 0", color:"#64748b", fontSize:13}}>데이터 불러오는 중...</div>
        ) : (
          <>
            {tab === "dashboard" && (
              <div style={{padding:"20px 16px"}}>
                <div style={{marginBottom:20}}>
                  <div style={{fontSize:22, fontWeight:800, letterSpacing:"-0.5px"}}>안녕하세요 👋</div>
                  <div style={{fontSize:12, color:"#64748b", marginTop:2}}>{new Date().toLocaleDateString("ko-KR", {year:"numeric", month:"long", day:"numeric", weekday:"long"})}</div>
                </div>
                {(() => {
                  const todayPlans = sortedGoals.flatMap(g => {
                    const plan = (g.weeklyPlans[todayWS] || {})[today];
                    return plan?.plan ? [{ goal: g, plan }] : [];
                  });
                  return todayPlans.length > 0 && (
                    <div style={{background:"#0d1526", border:"1px solid #1e293b", borderRadius:14, padding:"14px 16px", marginBottom:16}}>
                      <div style={{fontSize:11, color:"#64748b", fontWeight:600, marginBottom:10, textTransform:"uppercase", letterSpacing:1}}>📅 오늘의 계획</div>
                      {todayPlans.map(({ goal: g, plan }) => (
                        <div key={g.id} style={{display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderBottom:"1px solid #1e293b"}}>
                          <div style={{width:8, height:8, borderRadius:"50%", background:g.color, flexShrink:0}}/>
                          <div style={{flex:1, fontSize:13, color:"#cbd5e1"}}>{plan.plan}</div>
                          <div style={{fontSize:11, color: plan.done ? g.color : "#475569", fontWeight:600}}>{plan.done ? "✓ 완료" : "미완"}</div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
                <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16}}>
                  {[
                    {label:"진행 중 Projects", value:goals.length, unit:"개", color:"#4ADE80"},
                    {label:"이번 주 완료", value:goals.reduce((a,g) => a + Object.values(g.weeklyPlans[todayWS]||{}).filter(p => p.done).length, 0), unit:"일", color:"#60A5FA"},
                    {label:"작성한 일지", value:journals.length, unit:"편", color:"#F472B6"},
                    {label:"총 공부시간", value:journals.reduce((a,j) => a+j.duration, 0), unit:"분", color:"#FBBF24"},
                  ].map(s => (
                    <div key={s.label} style={{background:"#0d1526", border:"1px solid #1e293b", borderRadius:14, padding:"14px"}}>
                      <div style={{fontSize:10, color:"#64748b", marginBottom:2}}>{s.label}</div>
                      <div style={{fontSize:26, fontWeight:800, color:s.color}}>{s.value}<span style={{fontSize:12, fontWeight:400, color:"#475569", marginLeft:3}}>{s.unit}</span></div>
                    </div>
                  ))}
                </div>
                <div style={{fontSize:13, fontWeight:700, color:"#94a3b8", marginBottom:10, display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                  <span>Projects</span>
                  <button onClick={() => setTab("goals")} style={{background:"transparent", border:"none", color:"#4ADE80", fontSize:11, cursor:"pointer"}}>전체보기 ›</button>
                </div>
                <div style={{display:"flex", flexDirection:"column", gap:10, marginBottom:20}}>
                  {sortedGoals.map(g => {
                    const prog = getWeeklyProgress(g.weeklyPlans);
                    const dl = getDaysLeft(g.endDate);
                    return (
                      <div key={g.id} onClick={() => { setSelectedGoal(g); setTab("goals"); }} style={{background:"#0d1526", border:"1px solid #1e293b", borderRadius:14, padding:"14px 16px", cursor:"pointer", display:"flex", alignItems:"center", gap:12}}>
                        <div style={{width:36, height:36, borderRadius:10, background:`${g.color}22`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0}}>
                          <div style={{width:10, height:10, borderRadius:"50%", background:g.color}}/>
                        </div>
                        <div style={{flex:1, minWidth:0}}>
                          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4}}>
                            <div style={{fontWeight:700, fontSize:13, display:"flex", alignItems:"center", gap:4}}>{g.pinned && <span style={{fontSize:10}}>📌</span>}{g.title}</div>
                            <div style={{fontSize:12, fontWeight:800, color:g.color}}>{prog}%</div>
                          </div>
                          <Progress value={prog} color={g.color}/>
                          <div style={{fontSize:10, color: dl<7 ? "#F472B6" : "#475569", marginTop:4}}>{dl>0 ? `D-${dl}` : "마감됨"} · {g.subject}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{fontSize:13, fontWeight:700, color:"#94a3b8", marginBottom:10, display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                  <span>Recent Journal</span>
                  <button onClick={() => setTab("journal")} style={{background:"transparent", border:"none", color:"#4ADE80", fontSize:11, cursor:"pointer"}}>전체보기 ›</button>
                </div>
                <div style={{display:"flex", flexDirection:"column", gap:8}}>
                  {journals.slice(0,3).map(j => {
                    const g = goals.find(x => x.id === j.goalId);
                    return (
                      <div key={j.id} style={{background:"#0d1526", border:"1px solid #1e293b", borderLeft:`3px solid ${g?.color||"#334155"}`, borderRadius:12, padding:"12px 14px", display:"flex", gap:10}}>
                        <div style={{fontSize:20}}>{j.mood}</div>
                        <div style={{flex:1, minWidth:0}}>
                          <div style={{display:"flex", justifyContent:"space-between", marginBottom:3}}>
                            <span style={{fontSize:11, color:g?.color||"#64748b", fontWeight:600}}>{g?.title||"?"}</span>
                            <span style={{fontSize:10, color:"#475569"}}>{j.date}</span>
                          </div>
                          <p style={{fontSize:12, color:"#94a3b8", margin:0, lineHeight:1.5, overflow:"hidden", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical"}}>{j.content}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "goals" && (
              <div style={{padding:"20px 16px"}}>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18}}>
                  <div style={{fontSize:22, fontWeight:800}}>Projects</div>
                  <button onClick={() => setShowNewGoal(true)} style={{background:"#4ADE80", color:"#0a0f1e", border:"none", borderRadius:9, padding:"9px 14px", fontWeight:700, fontSize:12, cursor:"pointer"}}>+ New</button>
                </div>
                {showNewGoal && (
                  <div style={{background:"#0d1526", border:"1px solid #4ADE80", borderRadius:14, padding:18, marginBottom:16}}>
                    <div style={{fontSize:14, fontWeight:700, marginBottom:14}}>새 Project 추가</div>
                    <div style={{display:"flex", flexDirection:"column", gap:10}}>
                      <input placeholder="프로젝트 제목" value={newGoal.title} onChange={e => setNewGoal({...newGoal, title:e.target.value})} style={inputStyle}/>
                      <input placeholder="과목 / 분야" value={newGoal.subject} onChange={e => setNewGoal({...newGoal, subject:e.target.value})} style={inputStyle}/>
                      <div style={{display:"flex", gap:8}}>
                        <div style={{flex:1}}><div style={{fontSize:10, color:"#64748b", marginBottom:3}}>시작일</div><input type="date" value={newGoal.startDate} onChange={e => setNewGoal({...newGoal, startDate:e.target.value})} style={inputStyle}/></div>
                        <div style={{flex:1}}><div style={{fontSize:10, color:"#64748b", marginBottom:3}}>마감일</div><input type="date" value={newGoal.endDate} onChange={e => setNewGoal({...newGoal, endDate:e.target.value})} style={inputStyle}/></div>
                      </div>
                      <div style={{display:"flex", gap:7}}>
                        {COLORS.map(c => <div key={c} onClick={() => setNewGoal({...newGoal, color:c})} style={{width:24, height:24, borderRadius:"50%", background:c, cursor:"pointer", border: newGoal.color===c ? "2px solid #fff" : "2px solid transparent"}}/>)}
                      </div>
                      <div style={{display:"flex", gap:8}}>
                        <button onClick={addGoal} style={{flex:1, background:"#4ADE80", color:"#0a0f1e", border:"none", borderRadius:8, padding:"10px", fontWeight:700, cursor:"pointer", fontSize:13}}>저장</button>
                        <button onClick={() => setShowNewGoal(false)} style={{flex:1, background:"#1e293b", color:"#94a3b8", border:"none", borderRadius:8, padding:"10px", cursor:"pointer", fontSize:13}}>취소</button>
                      </div>
                    </div>
                  </div>
                )}
                <div style={{display:"flex", flexDirection:"column", gap:12}}>
                  {sortedGoals.map(g => {
                    const prog = getWeeklyProgress(g.weeklyPlans);
                    const open = selectedGoal?.id === g.id;
                    return (
                      <div key={g.id} style={{background:"#0d1526", border:`1px solid ${open ? g.color : "#1e293b"}`, borderRadius:14, overflow:"hidden", transition:"border-color 0.2s"}}>
                        <div style={{padding:"14px 16px"}}>
                          <div style={{display:"flex", alignItems:"center", gap:10}}>
                            <div onClick={() => setSelectedGoal(open ? null : g)} style={{flex:1, cursor:"pointer", display:"flex", alignItems:"center", gap:10}}>
                              <div style={{width:10, height:10, borderRadius:"50%", background:g.color, flexShrink:0}}/>
                              <div style={{flex:1, minWidth:0}}>
                                <div style={{fontWeight:700, fontSize:14, display:"flex", alignItems:"center", gap:4}}>{g.pinned && <span style={{fontSize:10}}>📌</span>}{g.title}</div>
                                <div style={{fontSize:11, color:"#64748b"}}>{g.subject} · D-{getDaysLeft(g.endDate)}</div>
                              </div>
                              <div style={{textAlign:"right", flexShrink:0}}><div style={{fontSize:16, fontWeight:800, color:g.color}}>{prog}%</div></div>
                              <div style={{fontSize:14, color:"#334155", transform: open ? "rotate(180deg)" : "rotate(0)", transition:"transform 0.2s", flexShrink:0}}>▾</div>
                            </div>
                            <button onClick={e => { e.stopPropagation(); setManageGoal(g); }} style={{background:"#1e293b", border:"none", borderRadius:7, width:32, height:32, cursor:"pointer", color:"#94a3b8", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0}}>⋯</button>
                          </div>
                          <div style={{marginTop:10}}><Progress value={prog} color={g.color}/></div>
                        </div>
                        {open && <WeeklyCalendar goal={g} goals={goals} setGoals={setGoals}/>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "journal" && (
              <div style={{padding:"20px 16px"}}>
                <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18}}>
                  <div style={{fontSize:22, fontWeight:800}}>Journal</div>
                  <button onClick={() => setShowNewJournal(true)} style={{background:"#F472B6", color:"#0a0f1e", border:"none", borderRadius:9, padding:"9px 14px", fontWeight:700, fontSize:12, cursor:"pointer"}}>+ 일지 쓰기</button>
                </div>
                {showNewJournal && (
                  <div style={{background:"#0d1526", border:"1px solid #F472B6", borderRadius:14, padding:18, marginBottom:16}}>
                    <div style={{fontSize:14, fontWeight:700, marginBottom:14}}>오늘의 공부 일지</div>
                    <div style={{display:"flex", flexDirection:"column", gap:10}}>
                      <div>
                        <div style={labelStyle}>어떤 Project의 일지인가요?</div>
                        <select value={newJournal.goalId} onChange={e => setNewJournal({...newJournal, goalId:e.target.value})} style={{...inputStyle, marginTop:4}}>
                          <option value="">-- 선택하세요 --</option>
                          {goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                        </select>
                      </div>
                      <div>
                        <div style={labelStyle}>오늘의 기분</div>
                        <div style={{display:"flex", gap:6, marginTop:6, flexWrap:"wrap"}}>
                          {MOODS.map(m => (
                            <button key={m} onClick={() => setNewJournal({...newJournal, mood:m})} style={{fontSize:22, background: newJournal.mood===m ? "#1e293b" : "transparent", border: newJournal.mood===m ? "1px solid #F472B6" : "1px solid transparent", borderRadius:8, padding:"4px 7px", cursor:"pointer"}}>{m}</button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div style={labelStyle}>공부 시간 (분)</div>
                        <input type="number" placeholder="예: 90" value={newJournal.duration} onChange={e => setNewJournal({...newJournal, duration:e.target.value})} style={{...inputStyle, marginTop:4}}/>
                      </div>
                      <div>
                        <div style={labelStyle}>오늘 느낀 점</div>
                        <textarea placeholder="오늘 배운 것, 어려웠던 점, 느낀 점..." value={newJournal.content} onChange={e => setNewJournal({...newJournal, content:e.target.value})} style={{...inputStyle, marginTop:4, minHeight:90, resize:"vertical"}}/>
                      </div>
                      <div style={{display:"flex", gap:8}}>
                        <button onClick={addJournal} style={{flex:1, background:"#F472B6", color:"#0a0f1e", border:"none", borderRadius:8, padding:"10px", fontWeight:700, cursor:"pointer", fontSize:13}}>저장</button>
                        <button onClick={() => setShowNewJournal(false)} style={{flex:1, background:"#1e293b", color:"#94a3b8", border:"none", borderRadius:8, padding:"10px", cursor:"pointer", fontSize:13}}>취소</button>
                      </div>
                    </div>
                  </div>
                )}
                <div style={{display:"flex", flexDirection:"column", gap:10}}>
                  {goals.map(g => {
                    const count = journals.filter(j => j.goalId === g.id).length;
                    const last = journals.filter(j => j.goalId === g.id).sort((a,b) => b.date.localeCompare(a.date))[0];
                    return (
                      <div key={g.id} onClick={() => setJournalBook(g)} style={{background:"#0d1526", border:"1px solid #1e293b", borderRadius:14, padding:"16px", cursor:"pointer", display:"flex", alignItems:"center", gap:14, borderLeft:`4px solid ${g.color}`}}>
                        <div style={{width:44, height:52, background:`${g.color}22`, border:`1px solid ${g.color}44`, borderRadius:6, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", flexShrink:0, gap:2}}>
                          <div style={{fontSize:18}}>📓</div>
                          <div style={{fontSize:8, color:g.color, fontWeight:700}}>{count}편</div>
                        </div>
                        <div style={{flex:1, minWidth:0}}>
                          <div style={{fontWeight:700, fontSize:14, color:"#fff", marginBottom:2}}>{g.title}</div>
                          <div style={{fontSize:11, color:"#64748b", marginBottom:4}}>{g.subject}</div>
                          {last
                            ? <div style={{fontSize:11, color:"#475569"}}>최근: {last.date} {last.mood}</div>
                            : <div style={{fontSize:11, color:"#334155", fontStyle:"italic"}}>아직 일지가 없어요</div>
                          }
                        </div>
                        <div style={{fontSize:14, color:"#334155"}}>›</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <nav style={{position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:430, background:"#0d1526", borderTop:"1px solid #1e293b", display:"flex", zIndex:10}}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{flex:1, padding:"12px 0 10px", border:"none", background:"transparent", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3}}>
            <span style={{fontSize:18, opacity: tab===t.id ? 1 : 0.4}}>{t.icon}</span>
            <span style={{fontSize:9, fontWeight: tab===t.id ? 700 : 400, color: tab===t.id ? "#4ADE80" : "#475569", letterSpacing:0.5}}>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}