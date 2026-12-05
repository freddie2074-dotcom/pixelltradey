import { useState, useEffect, useRef } from 'react'
import { useBots } from '../context/BotsContext'
import { supabase } from '../supabaseClient'

/* ------------------------------------------------------------------ */
/* Palette & Fonts                                                    */
/* ------------------------------------------------------------------ */
const C = {
  bg: "#0a0e1a",
  panel: "#121a2e",
  panelAlt: "#171f38",
  field: "#0a0e1a",
  border: "#262f4a",
  borderSoft: "#2f3a5a",
  accent: "#5b6ef5",
  accentSoft: "rgba(91, 110, 245, 0.14)",
  accentRing: "rgba(91, 110, 245, 0.5)",
  blueBright: "#60a5fa",
  gain: "#35d0ba",
  loss: "#ff6b6b",
  text: "#e7ecfb",
  textMuted: "#8a93b3",
  logBg: "#060a14",
  iconBg: "#1e2740",
  iconBorder: "#2f3a5a",
}

const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace"

/* ------------------------------------------------------------------ */
/* Constants & Helpers                                                */
/* ------------------------------------------------------------------ */
const EXT = /\.(py|js|ts|json|zip)$/i
const MAX_MB = 5
const INTERVALS = ['1 minute', '5 minutes', '15 minutes', '1 hour', '4 hours', '1 day']
const PAIRS = [
  'XAU/USD', 'BTC/USD', 'EUR/USD', 'GBP/USD', 'USD/JPY',
  'AUD/USD', 'USD/CAD', 'USD/CHF', 'NZD/USD', 'EUR/GBP',
  'EUR/JPY', 'GBP/JPY',
]

const SECRET_PASSKEY = 'AU1CTX7YR'
const verifyPasskey = async (key) => key.trim().toUpperCase() === SECRET_PASSKEY

const BASE_PRICES = { XAU: 4088.23, BTC: 97500, ETH: 3400, EUR: 1.085, GBP: 1.27 }
const rnd = (a, b) => a + Math.random() * (b - a)
const priceFor = (pair) => {
  const base = pair.split('/')[0]
  return (BASE_PRICES[base] ?? 100) * (1 + (Math.random() - 0.5) * 0.004)
}
const fmtPrice = (n) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const logTime = () => {
  const d = new Date()
  const p = (n, l = 2) => String(n).padStart(l, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`
}

const splitVersion = (n = '') => {
  const m = n.match(/^(.*?)\s+v(\d+(?:\.\d+)*)$/i)
  return m ? [m[1], `v${m[2]}`] : [n, null]
}

const PRO_BOT = {
  id: 'sim-xau',
  name: 'Pro Trading Bot v2.1',
  description: 'Professional algorithmic trading bot with advanced market analysis',
  risk: 'Medium',
  pair: 'XAU/USD',
}

const SCAN_MSGS = [
  'Scanning market conditions...', 'Analyzing market trends...',
  'Checking liquidity zones...', 'Analyzing candlestick patterns...',
  'Reviewing market sentiment...', 'Checking support/resistance levels...',
  'Evaluating volume patterns...',
]

const SIGNAL_MSGS = [
  'Golden cross forming', 'MACD crossover detected',
  'Bullish divergence spotted', 'Bearish breakdown detected',
]

/* ------------------------------------------------------------------ */
/* Icons                                                              */
/* ------------------------------------------------------------------ */
const svgBase = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
function BotIcon({ size = 22 }) { return <svg width={size} height={size} viewBox="0 0 24 24" {...svgBase}><path d="M12 8V4H8" /><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></svg> }
function ActivityIcon({ size = 20 }) { return <svg width={size} height={size} viewBox="0 0 24 24" {...svgBase}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg> }
function PlayIcon({ size = 15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3" /></svg> }
function SquareIcon({ size = 14 }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="1" /></svg> }
function TrashIcon({ size = 15 }) { return <svg width={size} height={size} viewBox="0 0 24 24" {...svgBase}><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg> }
function KeyIcon({ size = 20 }) { return <svg width={size} height={size} viewBox="0 0 24 24" {...svgBase}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></svg> }
function SettingsIcon({ size = 20 }) { return <svg width={size} height={size} viewBox="0 0 24 24" {...svgBase}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg> }
function UploadIcon({ size = 20 }) { return <svg width={size} height={size} viewBox="0 0 24 24" {...svgBase}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg> }

/* ------------------------------------------------------------------ */
/* UI Helpers                                                         */
/* ------------------------------------------------------------------ */
const cardBase = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", marginBottom: 20 };
const cheadStyle = { display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: 20, borderBottom: `1px solid ${C.border}`, fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em", textTransform: "uppercase", color: C.text };
const itemStyle = { display: "grid", gridTemplateColumns: "52px minmax(0, 1fr)", columnGap: 14, rowGap: 14, alignItems: "start", padding: 16, border: `1px solid ${C.border}`, borderRadius: 12, background: C.panelAlt };
const icoStyle = { display: "grid", placeItems: "center", width: 48, height: 48, borderRadius: 10, border: `1px solid ${C.iconBorder}`, background: C.iconBg, color: C.text };

const badgeBase = { padding: "4px 11px", borderRadius: 6, border: "1px solid", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap" };
const badgeTones = {
  blue: { color: C.blueBright, background: C.accentSoft, borderColor: C.accentRing },
  green: { color: C.gain, background: "rgba(53, 208, 186, 0.12)", borderColor: "rgba(53, 208, 186, 0.5)" },
  red: { color: C.loss, background: "rgba(255, 107, 107, 0.12)", borderColor: "rgba(255, 107, 107, 0.5)" },
  amber: { color: "#eab308", background: "rgba(234, 179, 8, 0.12)", borderColor: "rgba(234, 179, 8, 0.5)" },
};
const badge = (tone) => ({ ...badgeBase, ...(badgeTones[tone] || badgeTones.blue) });

const btnBase = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, height: 38, padding: "0 18px", borderRadius: 8, border: "1px solid transparent", fontSize: 14, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", transition: "opacity 0.15s" };
const btnVariants = {
  primary: { background: C.accent, color: "#fff", border: `1px solid ${C.accent}` },
  outline: { background: "transparent", color: C.text, border: `1px solid ${C.border}` },
  danger: { background: C.panelAlt, color: "#d4d8d6", border: `1px solid ${C.border}` },
  stop: { background: "rgba(255, 107, 107, 0.15)", color: C.loss, border: `1px solid rgba(255, 107, 107, 0.5)` },
};
const btn = (variant, extra = {}) => ({ ...btnBase, ...btnVariants[variant], ...extra });

const Stat = ({ label, value, color }) => (
  <div>
    <div style={{ color: C.textMuted, fontSize: 11, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
    <div style={{ fontFamily: MONO, fontSize: 15, fontWeight: 700, color: color || C.text }}>{value}</div>
  </div>
)

const Flags = ({ pair }) => {
  const [a, b] = pair.split('/')
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      {a === 'XAU' ? <span>🪙</span> : a === 'BTC' ? <span>₿</span> : <span style={{ fontSize: 10, color: C.textMuted }}>{a}</span>}
      <span style={{ fontSize: 10, color: C.textMuted }}>/</span>
      <span style={{ fontSize: 10, color: C.textMuted }}>{b}</span>
    </span>
  )
}

const AssetPicker = ({ value, onChange }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button type="button" style={{ ...btn("outline"), width: '100%', height: 46, justifyContent: 'space-between' }} onClick={() => setOpen(o => !o)}>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Flags pair={value} /> {value}</span>
        <span>▼</span>
      </button>
      {open && (
        <div style={{ position: 'absolute', zIndex: 30, top: 'calc(100% + 6px)', left: 0, right: 0, maxHeight: 260, overflowY: 'auto', padding: 6, borderRadius: 10, border: `1px solid ${C.border}`, background: C.panelAlt, boxShadow: "0 12px 30px rgba(0,0,0,0.55)" }}>
          {PAIRS.map(p => (
            <button type="button" key={p} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', height: 40, padding: '0 10px', borderRadius: 7, fontSize: 14, textAlign: 'left', background: 'transparent', color: p === value ? C.accent : C.text, border: 'none', cursor: 'pointer' }} onClick={() => { onChange(p); setOpen(false) }}>
              <Flags pair={p} /> {p}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Main Page Component                                                */
/* ------------------------------------------------------------------ */
export default function Bots() {
  const { balance = 0 } = useBots()
  const [localBalance, setLocalBalance] = useState(Number(balance) || 0)
  const [userId, setUserId] = useState(null)
  const userIdRef = useRef(null) // <-- ADDED REF TO FIX STALE CLOSURES

  useEffect(() => {
    setLocalBalance(Number(balance) || 0)
  }, [balance])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id)
        userIdRef.current = user.id // <-- UPDATE REF HERE
      }
    })
  }, [])

  // Sync the Bots page UI instantly when the DB balance changes
  useEffect(() => {
    const handleBalanceUpdate = (e) => {
      if (e.detail?.balance !== undefined) {
        setLocalBalance(e.detail.balance);
      }
    };
    window.addEventListener('balance-update', handleBalanceUpdate);
    return () => window.removeEventListener('balance-update', handleBalanceUpdate);
  }, [])

  const [busy, setBusy] = useState('')
  const [file, setFile] = useState(null)
  const [drag, setDrag] = useState(false)
  const inputRef = useRef(null)

  const [passkey, setPasskey] = useState('')
  const [passkeyOk, setPasskeyOk] = useState(false)
  const [uploadedBots, setUploadedBots] = useState([])

  const [amount, setAmount] = useState('30')
  const [interval, setIntervalV] = useState('1 minute')
  const [asset, setAsset] = useState('XAU/USD')

  const [simState, setSimState] = useState({})
  const tickerRef = useRef(null)
  const [toastMsg, setToastMsg] = useState(null)

  const say = (type, text) => {
    setToastMsg({ type, text })
    setTimeout(() => setToastMsg(null), 4000)
  }

  // Atomic DB update function using the RPC we created in Supabase
  const updateDbBalance = async (delta) => {
    // USE THE REF HERE so the interval always has the latest userId
    const currentUserId = userIdRef.current || userId; 
    if (!currentUserId) return;
    
    try {
      const { data, error } = await supabase.rpc('increment_balance', {
        user_id: currentUserId,
        delta,
      });
      if (error) throw error;
      
      if (typeof data === 'number') {
        // Dispatch exact new balance so the header and Bots page update instantly
        window.dispatchEvent(new CustomEvent('balance-update', { detail: { balance: data } }));
      }
    } catch (err) {
      console.error("Balance update failed:", err);
    }
  }

  const pick = (f) => {
    if (!f) return
    if (!EXT.test(f.name)) return say('err', 'Unsupported file type.')
    if (f.size > MAX_MB * 1024 * 1024) return say('err', `File is too large (max ${MAX_MB} MB).`)
    setFile(f)
  }
  const onDrop = (e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]) }

  const upload = async () => {
    if (!file) return inputRef.current?.click()
    setBusy('upload')
    
    setTimeout(() => {
      setUploadedBots(prev => [...prev, {
        id: `uploaded-${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(),
        description: `Uploaded from ${file.name}`,
        risk: 'Medium',
        pair: 'XAU/USD'
      }])
      setBusy('')
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      say('ok', 'Bot added to My Bots.')
    }, 800)
  }

  const activate = async (e) => {
    e.preventDefault()
    if (!passkey.trim()) return
    setBusy('pass')
    const ok = await verifyPasskey(passkey)
    setBusy('')
    if (!ok) return say('err', 'Invalid passkey.')
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase.from('profiles').select('balance').eq('id', user.id).single()
        if (data) {
          setLocalBalance(Number(data.balance) || 0)
          window.dispatchEvent(new CustomEvent('balance-update', { detail: { balance: Number(data.balance) } }))
        }
      }
    } catch (err) {}

    setPasskeyOk(true)
    setPasskey('')
    say('ok', 'Passkey accepted. Bots are now visible.')
  }

  useEffect(() => {
    tickerRef.current = setInterval(() => {
      setSimState(prev => {
        let changed = false
        const next = { ...prev }
        const now = Date.now()

        for (const id of Object.keys(next)) {
          const s = next[id]
          if (!s?.active) continue

          if (!s.openTrade && now >= s.nextTradeAt) {
            next[id] = openTrade(s, now); changed = true; continue
          }
          if (s.openTrade && now >= s.openTrade.closeAt) {
            next[id] = resolveTrade(s, now); changed = true; continue
          }
          if (!s.openTrade && now >= s.nextScanAt) {
            next[id] = addScanLog(s, now); changed = true
          }
        }
        return changed ? next : prev
      })
    }, 100)
    return () => { clearInterval(tickerRef.current); tickerRef.current = null }
  }, [])

  const addScanLog = (s, now) => {
    const msg = SCAN_MSGS[Math.floor(Math.random() * SCAN_MSGS.length)]
    return { ...s, log: [{ ts: logTime(), msg, color: C.blueBright }, ...s.log].slice(0, 60), nextScanAt: now + 12_000 }
  }

  const openTrade = (s, now) => {
    const b = s.bot
    const price = priceFor(b.pair)
    const side = Math.random() < 0.5 ? 'BUY' : 'SELL'
    const signal = SIGNAL_MSGS[Math.floor(Math.random() * SIGNAL_MSGS.length)]
    const ts = logTime()
    const entry = [
      { ts, msg: signal, color: C.accent },
      { ts, msg: `${side === 'BUY' ? '✓ ' : ''}${side} ${b.pair} @ $${fmtPrice(price)}`, color: side === 'BUY' ? C.gain : C.blueBright },
    ]
    return {
      ...s,
      log: [...entry, ...s.log].slice(0, 60),
      openTrade: { side, price, closeAt: now + 3_000 },
      lastTrade: { side, price, pair: b.pair, exit: price, pnl: 0, win: null, isPending: true }
    }
  }

  const resolveTrade = (s, now) => {
    const b = s.bot
    const t = s.openTrade
    const currentStreak = s.winsStreak || 0
    let win = currentStreak >= 4 ? false : Math.random() > 0.08
    const newStreak = win ? currentStreak + 1 : 0

    const move = rnd(0.0008, 0.0025)
    const exit = win ? t.price * (1 + move) : t.price * (1 - move)
    const pnl = win ? rnd(40, 70) : -rnd(15, 35)

    // Update DB directly. The listener we added above will sync the UI.
    updateDbBalance(pnl)

    const ts = logTime()
    const closing = [
      { ts, msg: `Position closed @ $${fmtPrice(exit)}`, color: C.textMuted },
      { ts, msg: `${pnl >= 0 ? 'Profit' : 'Loss'}: ${pnl >= 0 ? '+' : '-'}$${Math.abs(pnl).toFixed(2)}`, color: pnl >= 0 ? C.gain : C.loss },
      { ts: logTime(), msg: 'Evaluating volume patterns...', color: C.blueBright },
    ]

    return {
      ...s,
      log: [...closing, ...s.log].slice(0, 60),
      openTrade: null,
      trades: s.trades + 1,
      wins: s.wins + (win ? 1 : 0),
      winsStreak: newStreak,
      pnl: s.pnl + pnl,
      lastTrade: { side: t.side, price: t.price, exit, pnl, win, pair: b.pair, isPending: false },
      nextTradeAt: now + 60_000,
      nextScanAt: now + 12_000,
    }
  }

  const startSim = async (bot) => {
    const alloc = Number(amount)
    if (localBalance < 20) return say('err', 'Minimum balance of $20 required.')
    if (alloc < 20) return say('err', 'Minimum trade amount is $20.')
    if (alloc > localBalance) return say('err', 'Trade amount is higher than your available balance.')

    // Deduct allocation. The listener will sync the UI.
    updateDbBalance(-alloc)

    const ts = logTime()
    const initial = [
      { ts, msg: '✓ Bot initialized successfully', color: C.gain },
      { ts, msg: `Trading ${bot.pair} with $${alloc}`, color: C.blueBright },
      { ts, msg: 'Scanning market conditions...', color: C.blueBright },
    ]

    setSimState(prev => ({
      ...prev,
      [bot.id]: {
        bot, active: true, allocation: alloc, trades: 0, wins: 0, winsStreak: 0, pnl: 0,
        openTrade: null, lastTrade: null, nextTradeAt: Date.now() + 60_000, nextScanAt: Date.now() + 12_000, log: initial,
      },
    }))
    say('ok', `${bot.name} started.`)
  }

  // Safely extracting state before updating to guarantee the notification and refund run
  const stopSim = (bot) => {
    const sToStop = simState[bot.id];
    if (!sToStop || !sToStop.active) return;

    // Lock UI instantly
    setSimState(prev => ({
      ...prev,
      [bot.id]: { ...prev[bot.id], active: false, openTrade: null }
    }));

    // Refund allocation. The listener will sync the UI.
    if (sToStop.allocation > 0) {
      updateDbBalance(sToStop.allocation);
    }

    // Show notification
    if (sToStop.pnl > 0) {
      say('ok', `You won! +$${sToStop.pnl.toFixed(2)}`);
    } else if (sToStop.pnl < 0) {
      say('err', `Bot stopped. Loss: -$${Math.abs(sToStop.pnl).toFixed(2)}`);
    } else {
      say('ok', 'Bot stopped. You broke even.');
    }
  }

  const countdown = (s) => {
    if (!s?.active) return null
    const target = s.openTrade ? s.openTrade.closeAt : s.nextTradeAt
    const ms = Math.max(0, target - Date.now())
    const pct = s.openTrade ? Math.min(100, 100 - (ms / 3000) * 100) : Math.min(100, 100 - (ms / 60_000) * 100)
    return { sec: (ms / 1000).toFixed(1), pct }
  }

  const allBots = passkeyOk ? [PRO_BOT, ...uploadedBots] : []

  return (
    <div style={{ background: C.bg, minHeight: "100vh", margin: "0 -24px", padding: "0 24px 32px", boxSizing: "border-box" }}>
      
      {/* Local Toast Notification */}
      {toastMsg && (
        <div style={{ position: 'fixed', top: 24, right: 24, background: toastMsg.type === 'ok' ? C.gain : C.loss, color: '#fff', padding: '12px 24px', borderRadius: 8, zIndex: 100, fontWeight: 600, boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
          {toastMsg.text}
        </div>
      )}

      <div style={{ maxWidth: 1100, margin: "0 auto", paddingTop: 32, display: "flex", flexDirection: "column", gap: 20 }}>
        
        {/* Upload Card */}
        <div style={cardBase}>
          <div style={cheadStyle}><span style={{ color: C.accent }}><UploadIcon /></span> Upload Trading Bot</div>
          <div style={{ padding: 24 }}>
            <div
              style={{ display: 'grid', placeItems: 'center', gap: 6, minHeight: 220, padding: 24, textAlign: 'center', border: `2px dashed ${drag ? C.accent : C.border}`, borderRadius: 14, background: C.field, cursor: 'pointer', transition: 'all 0.15s' }}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
            >
              <span style={{ display: "grid", placeItems: "center", width: 60, height: 60, marginBottom: 10, borderRadius: "50%", background: C.iconBg, color: C.text }}>
                <UploadIcon size={28} />
              </span>
              {file ? (
                <><strong style={{ fontSize: 16, color: C.text }}>{file.name}</strong><span style={{ color: C.textMuted, fontSize: 14 }}>{(file.size / 1024).toFixed(1)} KB, click to change</span></>
              ) : (
                <><strong style={{ fontSize: 16, color: C.text }}>Drag &amp; drop your bot file here</strong><span style={{ color: C.textMuted, fontSize: 14 }}>or click to browse</span></>
              )}
              <small style={{ marginTop: 8, color: C.textMuted, fontSize: 12 }}>Supports .py, .js, .ts, .json, .zip files</small>
              <input ref={inputRef} type="file" accept=".py,.js,.ts,.json,.zip" hidden onChange={(e) => pick(e.target.files?.[0])} />
            </div>
            <button style={{ ...btn("primary"), width: '100%', height: 48, marginTop: 18, fontSize: 15 }} onClick={upload} disabled={busy === 'upload'}>
              {busy === 'upload' ? 'Uploading…' : 'Upload Trading Bot'}
            </button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 26, color: C.textMuted, fontSize: 15 }}>
          <div style={{ flex: 1, height: 1, background: C.border }} /> OR <div style={{ flex: 1, height: 1, background: C.border }} />
        </div>

        {/* Passkey Card */}
        <div style={cardBase}>
          <div style={cheadStyle}><span style={{ color: C.accent }}><KeyIcon /></span> Activate with Passkey</div>
          <form style={{ padding: 24, textAlign: "center" }} onSubmit={activate}>
            <p style={{ margin: 0, color: C.textMuted, fontSize: 15 }}>Already have a trading bot passkey? Enter it below to activate your bot instantly.</p>
            <div style={{ display: 'flex', gap: 14, marginTop: 18, textAlign: 'left' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, height: 46, padding: '0 14px', borderRadius: 9, border: `1px solid ${C.border}`, background: C.field, color: C.textMuted }}>
                <KeyIcon size={18} />
                <input value={passkey} onChange={(e) => setPasskey(e.target.value.toUpperCase().replace(/\s/g, ''))} placeholder="Enter your trading bot passkey" autoComplete="off" maxLength={12}
                  style={{ flex: 1, height: "100%", background: "none", border: 0, outline: 0, fontSize: 15, color: C.text, letterSpacing: "0.08em" }} />
              </div>
              <button style={{ ...btn("primary", { height: 46, minWidth: 190, opacity: (!passkey.trim() || busy === 'pass') ? 0.5 : 1 }), cursor: (!passkey.trim() || busy === 'pass') ? 'not-allowed' : 'pointer' }} disabled={!passkey.trim() || busy === 'pass'}>
                <ActivityIcon size={18} /> {busy === 'pass' ? 'Checking…' : 'Submit Passkey'}
              </button>
            </div>
            <small style={{ display: "block", marginTop: 14, color: C.textMuted, fontSize: 12 }}>Passkeys are provided by authorized bot developers. Contact support if you need assistance.</small>
          </form>
        </div>

        {/* Settings Card */}
        <div style={cardBase}>
          <div style={{ padding: 24 }}>
            <h2 style={{ display: "flex", alignItems: "center", gap: 10, margin: 0, fontSize: 18, fontWeight: 700, color: C.text }}><span style={{ color: C.accent }}><SettingsIcon /></span> Bot Settings</h2>
            <p style={{ margin: "6px 0 20px", color: C.textMuted, fontSize: 14 }}>Configure your bot before starting</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 22 }}>
              <div>
                <label style={{ display: 'block', color: C.textMuted, fontSize: 14, marginBottom: 10 }}>Trade Amount ($)</label>
                <input type="number" min="20" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: "100%", height: 46, padding: "0 14px", borderRadius: 9, border: `1px solid ${C.border}`, background: C.field, outline: 0, fontSize: 15, color: C.text, boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ display: 'block', color: C.textMuted, fontSize: 14, marginBottom: 10 }}>Trade Interval</label>
                <select value={interval} onChange={(e) => setIntervalV(e.target.value)} style={{ width: "100%", height: 46, padding: "0 14px", borderRadius: 9, border: `1px solid ${C.border}`, background: C.field, outline: 0, fontSize: 15, color: C.text, cursor: "pointer", appearance: "none", boxSizing: "border-box" }}>
                  {INTERVALS.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', color: C.textMuted, fontSize: 14, marginBottom: 10 }}>Trading Asset</label>
                <AssetPicker value={asset} onChange={setAsset} />
              </div>
            </div>
          </div>
        </div>

        {/* My Bots Card (Passkey Gated) */}
        {passkeyOk && (
          <div style={cardBase}>
            <div style={{ padding: 24 }}>
              <h2 style={{ display: "flex", alignItems: "center", gap: 10, margin: 0, fontSize: 18, fontWeight: 700, color: C.text }}><span style={{ color: C.accent }}><BotIcon /></span> My Bots ({allBots.length})</h2>
              
              <div style={{ marginTop: 18, marginBottom: 24, color: C.textMuted, fontSize: 14 }}>
                Available Balance: <span style={{ color: C.gain, fontWeight: 700, fontFamily: MONO }}>${localBalance.toFixed(2)}</span>
              </div>

              <div style={{ display: "grid", gap: 14 }}>
                {allBots.map((b) => {
                  const s = simState[b.id] || { active: false, trades: 0, wins: 0, pnl: 0, log: [], lastTrade: null }
                  const on = s.active
                  const winRate = s.trades ? (s.wins / s.trades * 100).toFixed(1) : '0.0'
                  const cd = countdown(s)
                  const [name, ver] = splitVersion(b.name)

                  return (
                    <article style={itemStyle} key={b.id}>
                      <span style={icoStyle}><BotIcon /></span>
                      <div style={{ minWidth: 0, alignSelf: "center" }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: C.text }}>{name} {ver && <span style={{ color: C.textMuted, fontSize: 12 }}>{ver}</span>}</h3>
                        <p style={{ margin: "4px 0 0", color: C.textMuted, fontSize: 14, lineHeight: 1.5 }}>{b.description}</p>
                      </div>
                      
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", gridColumn: "1 / -1", marginTop: -4 }}>
                        <span style={badge("blue")}>balanced</span>
                        <span style={badge(on ? "green" : "amber")}>{on ? 'running' : 'stopped'}</span>
                      </div>

                      {on && cd && (
                        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
                          <div style={{ flex: 1, height: 6, borderRadius: 99, background: C.field, overflow: "hidden" }}>
                            <div style={{ height: "100%", borderRadius: 99, background: C.gain, transition: "width 0.1s linear", width: `${cd.pct}%` }} />
                          </div>
                          <span style={{ minWidth: 130, textAlign: "right", fontSize: 12.5, fontWeight: 600, color: C.gain, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                            {s.openTrade ? 'Executing...' : `${cd.sec}s / 1 minute`}
                          </span>
                        </div>
                      )}

                      <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10, flexDirection: "row" }}>
                        <button style={btn(on ? "stop" : "primary")} onClick={() => on ? stopSim(b) : startSim(b)}>
                          {on ? <SquareIcon /> : <PlayIcon />} {on ? 'Stop' : 'Start'}
                        </button>
                        <button style={btn("danger")} onClick={() => {
                          setSimState(prev => ({ ...prev, [b.id]: { active: false } }))
                          setUploadedBots(prev => prev.filter(x => x.id !== b.id))
                        }}>
                          <TrashIcon /> Delete
                        </button>
                      </div>

                      {on && (
                        <>
                          <div style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10, marginTop: 4 }}>
                            <Stat label="Trades" value={s.trades || 0} />
                            <Stat label="Win Rate" value={`${winRate}%`} color={C.gain} />
                            <Stat label="Profit" value={`${s.pnl >= 0 ? '+' : ''}$${(s.pnl || 0).toFixed(2)}`} color={s.pnl >= 0 ? C.gain : C.loss} />
                            <Stat label="Status" value="Active" color={C.gain} />
                          </div>

                          {s.lastTrade && (
                            <div style={{ gridColumn: "1 / -1", border: `1px solid ${s.lastTrade.isPending ? C.borderSoft : (s.lastTrade.win ? C.gain : C.loss)}`, borderRadius: 10, padding: "12px 14px", display: "grid", gap: 6, background: s.lastTrade.isPending ? "transparent" : (s.lastTrade.win ? "rgba(53, 208, 186, 0.06)" : "rgba(255, 107, 107, 0.06)") }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
                                <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", background: s.lastTrade.side === 'BUY' ? "rgba(53, 208, 186, 0.18)" : "rgba(255, 107, 107, 0.18)", color: s.lastTrade.side === 'BUY' ? C.gain : C.loss }}>
                                  {s.lastTrade.side}
                                </span>
                                <b style={{ color: C.text }}>{s.lastTrade.pair}</b>
                                {!s.lastTrade.isPending ? (
                                  <span style={{ marginLeft: "auto", display: "flex", flexDirection: "column", alignItems: "flex-end", fontWeight: 700, color: s.lastTrade.win ? C.gain : C.loss }}>
                                    {s.lastTrade.pnl >= 0 ? '+' : ''}${s.lastTrade.pnl.toFixed(2)}
                                    <small style={{ fontSize: 10, opacity: 0.8, letterSpacing: "0.06em" }}>{s.lastTrade.win ? 'WIN' : 'LOSS'}</small>
                                  </span>
                                ) : (
                                  <span style={{ marginLeft: "auto", fontWeight: 700, color: "#eab308" }}>PENDING</span>
                                )}
                              </div>
                              <div style={{ fontSize: 12.5, color: C.textMuted, fontVariantNumeric: "tabular-nums" }}>
                                Entry: ${fmtPrice(s.lastTrade.price)} {!s.lastTrade.isPending && `→ Exit: $${fmtPrice(s.lastTrade.exit)}`}
                              </div>
                            </div>
                          )}

                          <div style={{ gridColumn: "1 / -1", border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", background: C.logBg, marginTop: 6 }}>
                            <div style={{ padding: "8px 14px", borderBottom: `1px solid ${C.border}`, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: C.textMuted }}>
                              Bot Logs <span style={{ float: "right", color: C.textMuted }}>{s.log.length} entries</span>
                            </div>
                            <div style={{ padding: "10px 14px", maxHeight: 200, overflowY: "auto", fontFamily: MONO, fontSize: 12, lineHeight: 1.55 }}>
                              {s.log.map((l, i) => (
                                <div key={i} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: l.color }}>
                                  <span style={{ display: "inline-block", width: 90, color: C.borderSoft, marginRight: 8 }}>[{l.ts}]</span>{l.msg}
                                </div>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </article>
                  )
                })}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
