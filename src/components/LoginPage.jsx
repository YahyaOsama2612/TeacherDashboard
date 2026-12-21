import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

/* Teacher sign-in — "Geometric" design: a red screen with slowly turning outline shapes, the sign-in card
   in the middle and four detail cards about the teacher's day around it (two on each side).
   Always one window: no scrollbar on any screen; on short screens the content scales down,
   on narrow screens / phones the detail cards hide and only the card shows. */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const Icon = ({ d, children }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d ? <path d={d} /> : children}</svg>
)
const Check = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
)

function Details({ side }) {
  if (side === 'left') {
    return (
      <div className="tg-col tg-col-l" aria-hidden="true">
        <div className="tg-detail tg-rise" style={{ animationDelay: '.35s' }}>
          <div className="tg-dhead">
            <span className="tg-dicon"><Icon><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3" /></Icon></span>
            <span className="tg-dbadge"><span className="tg-live" />UP NEXT</span>
          </div>
          <p className="tg-dt">Your next class</p>
          <p className="tg-ds">Everything for the class in one workspace — open it with one click.</p>
          <div className="tg-list">
            {[['Meeting link', 'Zoom or Meet'], ['Session sheet & answers', 'view only'], ['Your students', 'with balance']].map(([l, h], i) => (
              <div key={l} className="tg-li tg-slide" style={{ animationDelay: `${0.7 + i * 0.12}s` }}><span className="tg-dot" />{l}<em>{h}</em></div>
            ))}
          </div>
        </div>
        <div className="tg-detail tg-rise" style={{ animationDelay: '.5s' }}>
          <div className="tg-dhead">
            <span className="tg-dicon"><Icon d="M9 11l3 3L22 4" /></span>
            <span className="tg-dbadge">ATTENDANCE</span>
          </div>
          <p className="tg-dt">Attendance in one click</p>
          <p className="tg-ds">Mark everyone present, or one by one. Students with no sessions left are flagged.</p>
          <div className="tg-chips">
            <span className="tg-chip">Mark all</span><span className="tg-chip">Unlocks the lesson</span><span className="tg-chip">After the class ends</span>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="tg-col tg-col-r" aria-hidden="true">
      <div className="tg-detail tg-rise" style={{ animationDelay: '.45s' }}>
        <div className="tg-dhead">
          <span className="tg-dicon"><Icon d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></span>
          <span className="tg-dbadge">FEEDBACK</span>
        </div>
        <p className="tg-dt">Your ratings</p>
        <p className="tg-ds">Students rate every class you teach — read their stars and comments.</p>
        <div className="tg-stars">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="tg-star" style={{ animationDelay: `${0.8 + i * 0.12}s` }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></svg>
            </span>
          ))}
        </div>
      </div>
      <div className="tg-detail tg-rise" style={{ animationDelay: '.6s' }}>
        <div className="tg-dhead">
          <span className="tg-dicon"><Icon><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M17 8l-5-5-5 5" /><path d="M12 3v12" /></Icon></span>
          <span className="tg-dbadge">AFTER CLASS</span>
        </div>
        <p className="tg-dt">Close the class</p>
        <p className="tg-ds">A few quick steps after every session.</p>
        <div className="tg-list">
          {['Take attendance', 'Share your notes PDF', 'Add the recording', 'Rate your students'].map((l, i) => (
            <div key={l} className="tg-li"><span className="tg-tick" style={{ animationDelay: `${0.9 + i * 0.2}s` }}><Check /></span>{l}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const { login, loading, error, clearError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errEmail, setErrEmail] = useState('')
  const [errPassword, setErrPassword] = useState('')
  const [localError, setLocalError] = useState('')
  const [caps, setCaps] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')
    clearError()

    const trimmedEmail = email.trim()
    const eErr = !trimmedEmail ? 'Email is required.' : EMAIL_RE.test(trimmedEmail) ? '' : 'Enter a valid email address.'
    const pErr = !password ? 'Password is required.' : ''
    setErrEmail(eErr)
    setErrPassword(pErr)
    if (eErr || pErr) return

    try {
      await login(trimmedEmail, password)
    } catch (err) {
      setLocalError(err?.message || 'Invalid email or password. Please try again.')
    }
  }

  const activeError = localError || error
  const clearServerError = () => { if (activeError) { setLocalError(''); clearError() } }

  return (
    <div className="tg">
      <style>{CSS}</style>

      {/* outline shapes */}
      <div className="tg-shape tg-turn" style={{ width: 760, height: 760, left: -260, top: -300, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.14)' }} aria-hidden="true" />
      <div className="tg-shape" style={{ width: 520, height: 520, left: -140, top: -180, borderRadius: '50%', border: '1.5px dashed rgba(255,255,255,.12)' }} aria-hidden="true" />
      <div className="tg-shape tg-turn-r" style={{ width: 300, height: 300, right: '8%', bottom: -90, border: '1.5px solid rgba(255,255,255,.16)' }} aria-hidden="true" />
      <svg className="tg-shape tg-bob" width="260" height="230" viewBox="0 0 260 230" style={{ right: '12%', top: '7%' }} aria-hidden="true"><polygon points="130,8 252,222 8,222" fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="1.5" /></svg>
      <p className="tg-shape tg-glyph" style={{ left: '4%', top: '44%', fontSize: 120 }} aria-hidden="true">∑</p>
      <p className="tg-shape tg-glyph" style={{ right: '4%', top: '50%', fontSize: 150 }} aria-hidden="true">π</p>

      <div className="tg-fit">
        <Details side="left" />

        <div className="tg-center tg-rise">
          <div className="tg-brand">
            <div className="tg-tile">π</div>
            <p className="tg-name">MathsHouse <span>· Teacher</span></p>
          </div>

          <div className="tg-card">
            <form onSubmit={handleSubmit} noValidate>
              <p className="tg-k">Teacher portal</p>
              <h1 className="tg-h1">Ready to teach?</h1>
              <p className="tg-sub">Sign in with the email and password the admin gave you.</p>

              {activeError && (
                <div className="tg-alert" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                  <span>{activeError}</span>
                </div>
              )}

              <label htmlFor="teacher-email" className="tg-label">Email address<span className="tg-req" aria-hidden="true">*</span></label>
              <input
                id="teacher-email"
                type="email"
                required
                aria-required="true"
                aria-invalid={!!errEmail}
                autoComplete="email"
                className={`tg-field${errEmail ? ' bad' : ''}`}
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrEmail(''); clearServerError() }}
                placeholder="name@mathshouse.net"
                disabled={loading}
              />
              <p className="tg-err" role="alert">{errEmail}</p>

              <label htmlFor="teacher-password" className="tg-label" style={{ marginTop: 6 }}>Password<span className="tg-req" aria-hidden="true">*</span></label>
              <div style={{ position: 'relative' }}>
                <input
                  id="teacher-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  aria-required="true"
                  aria-invalid={!!errPassword}
                  autoComplete="current-password"
                  className={`tg-field${errPassword ? ' bad' : ''}`}
                  style={{ paddingRight: 64 }}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrPassword(''); clearServerError() }}
                  onKeyUp={(e) => setCaps(!!e.getModifierState?.('CapsLock'))}
                  onBlur={() => setCaps(false)}
                  placeholder="Enter your password"
                  disabled={loading}
                />
                <button type="button" className="tg-show" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {caps && <p className="tg-caps">Caps Lock is on</p>}
              <p className="tg-err" role="alert">{errPassword}</p>

              <button type="submit" className="tg-btn" disabled={loading}>
                {loading ? <><span className="tg-spin" aria-hidden="true" /> Signing in…</> : 'Access Teacher Portal'}
              </button>
              <p className="tg-foot"><span className="tg-req" aria-hidden="true">*</span> Required · Forgot your password? Ask the admin to set a new one.</p>
            </form>
          </div>
        </div>

        <Details side="right" />
      </div>
    </div>
  )
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
.tg{font-family:Inter,system-ui,sans-serif;color:#1f2937;height:100vh;height:100dvh;overflow:hidden;position:relative;background:#7d0a0a;display:flex;align-items:center;justify-content:center;padding:24px;text-align:left}
.tg *{box-sizing:border-box}
.tg p{margin:0}
.tg-shape{position:absolute;pointer-events:none}
.tg-glyph{font-weight:800;color:rgba(255,255,255,.07);line-height:1}
.tg-turn{animation:tg-turn 60s linear infinite}
.tg-turn-r{animation:tg-turn 80s linear infinite reverse}
.tg-bob{animation:tg-bob 7s ease-in-out infinite}
.tg-fit{position:relative;width:100%;max-width:1240px;display:grid;grid-template-columns:minmax(0,1fr) 430px minmax(0,1fr);gap:28px;align-items:center}
.tg-col{display:grid;gap:16px}
.tg-col-l{transform:translateY(-14px)}
.tg-col-r{transform:translateY(14px)}
.tg-detail{background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.2);border-radius:20px;padding:18px;color:#fff;backdrop-filter:blur(6px);transition:transform .3s cubic-bezier(.2,.8,.2,1),background .3s}
.tg-detail:hover{transform:translateY(-4px);background:rgba(255,255,255,.14)}
.tg-detail.tg-rise{animation-fill-mode:backwards}
.tg-dhead{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.tg-dicon{width:38px;height:38px;border-radius:11px;background:#fff;color:#7d0a0a;display:flex;align-items:center;justify-content:center}
.tg-dbadge{display:inline-flex;align-items:center;gap:7px;font-size:10.5px;font-weight:800;letter-spacing:.12em;padding:5px 10px;border-radius:99px;background:rgba(255,255,255,.14)}
.tg-live{width:7px;height:7px;border-radius:50%;background:#86efac;box-shadow:0 0 0 0 rgba(134,239,172,.7);animation:tg-pulse 1.8s ease-out infinite}
.tg-dt{font-size:16px;font-weight:800;letter-spacing:-.01em}
.tg-ds{margin-top:4px!important;font-size:12.5px;line-height:1.5;color:rgba(255,255,255,.82)}
.tg-list{display:grid;gap:6px;margin-top:12px}
.tg-li{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;background:rgba(255,255,255,.08);border-radius:10px;padding:7px 10px}
.tg-li em{margin-left:auto;font-style:normal;font-weight:500;font-size:11px;color:rgba(255,255,255,.7);white-space:nowrap}
.tg-dot{width:6px;height:6px;border-radius:50%;background:#fecaca;flex-shrink:0}
.tg-tick{width:20px;height:20px;border-radius:7px;background:#fff;color:#7d0a0a;display:flex;align-items:center;justify-content:center;flex-shrink:0;animation:tg-tick .4s cubic-bezier(.2,.8,.2,1) both}
.tg-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.tg-chip{font-size:11px;font-weight:700;padding:5px 10px;border-radius:99px;background:rgba(255,255,255,.14)}
.tg-stars{display:flex;gap:6px;margin-top:12px;color:#fcd34d}
.tg-star{animation:tg-star .45s cubic-bezier(.2,.8,.2,1) both}
.tg-center{display:flex;flex-direction:column;align-items:center}
.tg-brand{display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:16px;color:#fff}
.tg-tile{width:52px;height:52px;border-radius:16px;background:#fff;color:#7d0a0a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:28px;box-shadow:0 12px 30px rgba(0,0,0,.2)}
.tg-name{font-weight:800;font-size:18px}
.tg-name span{font-weight:600;opacity:.8;font-size:14px}
.tg-card{width:100%;background:#fff;border-radius:26px;padding:30px 32px;box-shadow:0 40px 80px rgba(0,0,0,.28)}
.tg-k{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7d0a0a;text-align:center}
.tg-h1{margin:6px 0 6px;font-size:28px;font-weight:800;letter-spacing:-.02em;color:#111827;text-align:center}
.tg-sub{font-size:14px;color:#4b5563;margin-bottom:20px!important;text-align:center;line-height:1.5}
.tg-alert{display:flex;gap:10px;align-items:flex-start;margin-bottom:14px;padding:10px 12px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;font-weight:500}
.tg-alert i{margin-top:2px}
.tg-label{display:block;font-size:13px;font-weight:600;margin:0 0 6px;color:#1f2937}
.tg-req{color:#b91c1c;margin-left:2px}
.tg-field{width:100%;height:50px;border:0;border-radius:12px;padding:0 14px;font:inherit;font-size:15px;color:#111827;background:#f5f1ef;outline:none;transition:background .2s,box-shadow .2s}
.tg-field::placeholder{color:#8b8b95}
.tg-field:focus{background:#fff;box-shadow:0 0 0 2px #7d0a0a}
.tg-field.bad{box-shadow:0 0 0 2px #dc2626;background:#fff}
.tg-field:disabled{opacity:.7}
.tg-show{position:absolute;right:4px;top:3px;height:44px;padding:0 12px;border:0;background:none;font:inherit;font-size:12px;font-weight:700;color:#7d0a0a;cursor:pointer}
.tg-caps{margin-top:8px!important;font-size:12px;font-weight:600;color:#92400e;background:#fef3c7;padding:6px 10px;border-radius:8px}
.tg-err{margin-top:6px!important;min-height:18px;font-size:12px;color:#b91c1c}
.tg-btn{width:100%;height:52px;margin-top:8px;border:0;border-radius:999px;background:#7d0a0a;color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:background .2s,transform .15s;box-shadow:0 10px 24px rgba(125,10,10,.3)}
.tg-btn:hover{background:#5a0707;transform:translateY(-1px)}
.tg-btn:disabled{opacity:.8;cursor:wait;transform:none}
.tg-foot{margin-top:14px!important;font-size:12px;color:#6b7280;text-align:center}
.tg-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(255,255,255,.4);border-top-color:#fff;animation:tg-spin .8s linear infinite}
.tg-rise{animation:tg-rise .7s cubic-bezier(.2,.8,.2,1) both}
.tg-slide{animation:tg-slide .5s cubic-bezier(.2,.8,.2,1) both}
@keyframes tg-turn{to{transform:rotate(360deg)}}
@keyframes tg-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
@keyframes tg-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes tg-slide{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}
@keyframes tg-tick{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@keyframes tg-star{from{opacity:0;transform:scale(.3) rotate(-30deg)}to{opacity:1;transform:none}}
@keyframes tg-pulse{0%{box-shadow:0 0 0 0 rgba(134,239,172,.7)}100%{box-shadow:0 0 0 10px rgba(134,239,172,0)}}
@keyframes tg-spin{to{transform:rotate(360deg)}}
/* one window, never a scrollbar */
@media (max-height:820px){.tg-fit{zoom:.94}}
@media (max-height:740px){.tg-fit{zoom:.86}}
@media (max-height:660px){.tg-fit{zoom:.78}}
@media (max-height:580px){.tg-fit{zoom:.7}}
/* the detail cards always show: beside the card in one column on medium widths, under it on phones */
@media (max-width:1100px){
  .tg-fit{grid-template-columns:minmax(0,430px) minmax(0,300px);justify-content:center;gap:20px}
  .tg-center{grid-column:1;grid-row:1 / span 2}
  .tg-col-l{grid-column:2;grid-row:1;align-self:end;transform:none}
  .tg-col-r{grid-column:2;grid-row:2;align-self:start;transform:none}
  .tg-col{gap:12px}
  .tg-ds,.tg-list,.tg-chips,.tg-stars{display:none}
  .tg-detail{padding:14px 16px}
  .tg-dhead{margin-bottom:8px}
}
@media (max-width:760px){
  .tg-fit{grid-template-columns:minmax(0,430px);gap:10px}
  .tg-center{grid-column:auto;grid-row:auto;order:-1;margin-bottom:4px}
  .tg-col-l,.tg-col-r{grid-column:auto;grid-row:auto;align-self:auto;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .tg-detail{padding:10px 12px;border-radius:14px;display:flex;align-items:center;gap:10px}
  .tg-dhead{margin-bottom:0}
  .tg-dicon{width:30px;height:30px;border-radius:9px}
  .tg-dicon svg{width:15px;height:15px}
  .tg-dbadge{display:none}
  .tg-dt{font-size:12.5px;line-height:1.25}
}
@media (max-width:520px){.tg{padding:14px}.tg-card{padding:22px 20px}.tg-brand{margin-bottom:12px}}
/* short phones: logo beside the name and no sub-line, so the cards still fit with an error showing */
@media (max-width:760px) and (max-height:720px){.tg-sub{display:none}.tg-h1{margin-bottom:14px}.tg-brand{flex-direction:row;margin-bottom:10px}.tg-tile{width:40px;height:40px;border-radius:12px;font-size:22px}}
@media (prefers-reduced-motion:reduce){.tg *{animation:none!important;transition:none!important}}
`
