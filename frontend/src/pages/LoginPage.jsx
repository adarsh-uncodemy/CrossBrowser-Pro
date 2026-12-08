import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Check, Command, Eye, EyeOff, Fingerprint, Globe2, LoaderCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getError } from '../api.js';

export default function LoginPage({ mode = 'login', notify }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const isRegister = mode === 'register';
  if (user) return <Navigate to="/" replace/>;
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  async function submit(event) {
    event.preventDefault(); setBusy(true);
    try {
      if (isRegister) await register(form); else await login({ email: form.email, password: form.password });
      notify(isRegister ? 'Your workspace is ready.' : 'Welcome back to CrossBrowser Pro.'); navigate('/');
    } catch (error) { notify(getError(error), 'error'); } finally { setBusy(false); }
  }
  return <div className="auth-screen">
    <div className="auth-art"><div className="auth-art-grid"/><div className="auth-brand"><div className="brand-mark"><Command size={23}/></div><div className="brand-wordmark">crossbrowser<span>pro</span></div></div><div className="auth-art-content"><div className="eyebrow eyebrow-light"><span/> QUALITY WITHOUT BLIND SPOTS</div><h1>One web.<br/><span>Every browser.</span><br/>Zero surprises.</h1><p>Find the inconsistencies your users would notice. Run dependable browser checks, understand failures and ship with confidence.</p><div className="auth-art-metrics"><div><b>3</b><span>Browser engines</span></div><div><b>4</b><span>Viewport presets</span></div><div><b>1</b><span>Clear report</span></div></div></div><div className="auth-art-bottom"><span><ShieldCheck size={15}/> Evidence-led quality checks</span><span>ENGINEERED FOR THE REAL WEB</span></div><div className="orbit orbit-one"/><div className="orbit orbit-two"/></div>
    <div className="auth-form-side"><div className="auth-form-wrap"><div className="mobile-auth-brand"><div className="brand-mark"><Command size={22}/></div><b>crossbrowser<span>pro</span></b></div><div className="auth-intro"><div className="auth-kicker"><Sparkles size={14}/> YOUR QA WORKSPACE</div><h2>{isRegister ? 'Create your workspace' : 'Welcome back'}</h2><p>{isRegister ? 'Start testing across the browsers your customers use.' : 'Sign in to pick up where your testing left off.'}</p></div>
      <form onSubmit={submit} className="auth-form">{isRegister && <label className="field"><span>Full name</span><input autoComplete="name" required minLength="2" placeholder="Your name" value={form.name} onChange={(e) => update('name', e.target.value)}/></label>}<label className="field"><span>Work email</span><input type="email" autoComplete="email" required placeholder="you@company.com" value={form.email} onChange={(e) => update('email', e.target.value)}/></label><label className="field"><span>Password</span><div className="password-wrap"><input type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : undefined} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} value={form.password} onChange={(e) => update('password', e.target.value)}/><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>{isRegister && <small>Use at least 8 characters.</small>}</label><button className="btn btn-primary auth-submit" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin"/> : null}{isRegister ? 'Create account' : 'Sign in to workspace'}<ArrowRight size={17}/></button></form>
      <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to CrossBrowser Pro?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></div><div className="auth-security"><Fingerprint size={16}/><span>Your workspace is private and protected with JWT authentication.</span></div><div className="auth-footnote">By continuing, you agree to use automated checks responsibly and only test websites you are authorized to assess.</div></div></div>
  </div>;
}
