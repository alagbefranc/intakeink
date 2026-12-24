import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent as PE } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "./button";
import { SegmentedControl } from "./segmented-control";
import { TextField } from "./text-field";
import { DecisionInbox } from "./decision-inbox";
import { TextReveal } from "./text-reveal";

type Pt = [number, number, number];
type Save = { view?: "client" | "artist"; step?: number; dob?: string[]; health?: Record<string, string>; note?: string; name?: string };

const Toy = ({ n, className = "" }: { n: string; className?: string }) => <img className={"toy " + className} src={`img/${n}.webp`} alt="" draggable={false} />;
const Words = ({ children, delay = 0 }: { children: string; delay?: number }) => <TextReveal as="span" text={children} delay={delay} stagger={45} duration={520} />;
const Squiggle = ({ className = "" }: { className?: string }) => {
  const d = "M12 34C20 10 30 10 38 28S56 46 64 28 82 10 90 28 108 46 116 28 130 12 138 20";
  return (
    <svg className={"squiggle " + className} viewBox="0 0 156 52" aria-hidden="true">
      <path d={d} stroke="#e6e51e" strokeWidth="19" />
      <path d={d} stroke="#000" strokeWidth="3.4" />
      <path d="M128 21l11-1 -1 11" stroke="#000" strokeWidth="3.4" />
    </svg>
  );
};
const Num = ({ children }: { children: ReactNode }) => <span className="num" aria-hidden="true">{children}</span>;
const Why = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="why"><b>{label}</b><p>{children}</p></div>
);
const Err = ({ children }: { children: ReactNode }) => <p className="err" role="alert"><i aria-hidden="true">!</i>{children}</p>;

/* ---------- 1. Opening ---------- */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function Open({ dob, setDob, next }: { dob: string[]; setDob: (d: string[]) => void; next: () => void }) {
  const [err, setErr] = useState("");
  const go = () => {
    const [d, m, y] = dob, dt = new Date(+y, +m - 1, +d);
    if (!d || !m || !y || y.length !== 4 || dt.getMonth() !== +m - 1 || +y < 1900 || dt > new Date()) return setErr("Enter your full date of birth.");
    setErr(""); next();
  };
  const part = (i: number, v: string) => { const n = [...dob]; n[i] = v; setDob(n); setErr(""); };
  return (
    <>
      <h1 className="hero">
        <Words>Hi Sam, let's get you</Words> <Toy n="ring" className="pop" /> <Words delay={240}>ready for Saturday</Words> <Squiggle />
      </h1>
      <p className="lead">Piercing with Jo, Sat 16 Jan, 2:00 pm. It takes about 3 minutes.</p>
      <section className="card">
        <div className="head"><Num>1</Num><h2>When were you born?</h2></div>
        <fieldset className="dob" data-bad={err ? "" : undefined}>
          <legend className="sr">Date of birth</legend>
          <label><span>Day</span><input id="day" inputMode="numeric" maxLength={2} autoComplete="bday-day" value={dob[0]} onChange={(e) => part(0, e.target.value.replace(/\D/g, ""))} /></label>
          <label><span>Month</span><select id="month" autoComplete="bday-month" value={dob[1]} onChange={(e) => part(1, e.target.value)}><option value="">Choose</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label><span>Year</span><input id="year" inputMode="numeric" maxLength={4} autoComplete="bday-year" value={dob[2]} onChange={(e) => part(2, e.target.value.replace(/\D/g, ""))} /></label>
        </fieldset>
        {err && <Err>{err}</Err>}
        <Why label="Why?">Jo checks your age against your photo ID on the day.</Why>
        <Button size="lg" onClick={go}>Continue</Button>
      </section>
    </>
  );
}

/* ---------- 2. Health ---------- */
const QS = [["diabetes", "Do you have diabetes?"], ["blood", "Do you take blood thinners?"], ["bleed", "Have you had problems with bleeding?"]] as const;
function Health({ a, setA, note, setNote, next }: { a: Record<string, string>; setA: (a: Record<string, string>) => void; note: string; setNote: (s: string) => void; next: () => void }) {
  const [tried, setTried] = useState(false);
  const missing = QS.filter(([k]) => !a[k]);
  const go = () => {
    if (!missing.length) return next();
    setTried(true);
    document.getElementById("q-" + missing[0][0])?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const yes = Object.values(a).includes("yes");
  return (
    <section className="card">
      <Toy n="heart" className="corner" />
      <div className="head"><Num>2</Num><h1>How's your health?</h1></div>
      {QS.map(([k, q]) => (
        <div className="q" key={k} id={"q-" + k}>
          <p id={"l-" + k}>{q}</p>
          <SegmentedControl aria-labelledby={"l-" + k} fullWidth size="lg" value={(a[k] ?? "") as string} onChange={(v) => setA({ ...a, [k]: v })} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
          {tried && !a[k] && <Err>Choose Yes or No.</Err>}
        </div>
      ))}
      <div className="fold" data-open={yes || undefined} inert={!yes}><div>
        <TextField id="note" label="Anything Jo should know?" optional size="lg" value={note} onChange={(e) => setNote(e.target.value)} />
      </div></div>
      <Why label="Private">Only the artists and owner at the shop can read this.</Why>
      <Button size="lg" onClick={go}>Continue</Button>
    </section>
  );
}

/* ---------- 3. Stencil, then ink ---------- */
function Sign({ name, setName, next }: { name: string; setName: (s: string) => void; next: () => void }) {
  const pad = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), pen = useRef<HTMLImageElement>(null), txt = useRef<HTMLSpanElement>(null);
  const strokes = useRef<Pt[][]>([]), live = useRef<number | null>(null), raf = useRef(0);
  const [size, setSize] = useState(76), [len, setLen] = useState(0), [auto, setAuto] = useState(false), [autoDone, setAutoDone] = useState(false);
  const [err, setErr] = useState(""), [signed, setSigned] = useState(false), [open, setOpen] = useState(false);
  const typed = name.trim(), rtl = /^[^A-Za-z]*[\u0590-\u08ff]/.test(typed), inked = len > 90 || autoDone;

  const fit = () => {
    const p = pad.current, t = txt.current;
    if (!p || !t || !typed) return;
    t.style.fontSize = "100px"; t.style.whiteSpace = "nowrap"; t.style.maxWidth = "none";
    const w = t.getBoundingClientRect().width;
    t.style.whiteSpace = ""; t.style.maxWidth = "";
    const px = Math.max(34, Math.min(92, ((p.clientWidth - 56) / w) * 100));
    t.style.fontSize = px + "px"; setSize(px);
  };
  // The observer and the font loader outlive this render, so they call the latest fit
  const refit = useRef(fit); refit.current = fit;
  useLayoutEffect(fit, [typed]);

  const seg = (c: CanvasRenderingContext2D, s: Pt[], i: number) => {
    const a = s[Math.max(0, i - 2)], b = s[Math.max(0, i - 1)], p = s[i];
    c.lineWidth = p[2]; c.beginPath();
    c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    c.quadraticCurveTo(b[0], b[1], (b[0] + p[0]) / 2, (b[1] + p[1]) / 2);
    c.stroke();
  };
  const redraw = () => {
    const c = cv.current, p = pad.current;
    if (!c || !p) return;
    const r = Math.min(3, devicePixelRatio || 1);
    c.width = p.clientWidth * r; c.height = p.clientHeight * r;
    const x = c.getContext("2d")!;
    x.setTransform(r, 0, 0, r, 0, 0); x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#000";
    strokes.current.forEach((s) => s.forEach((_, i) => seg(x, s, i)));
  };
  useEffect(() => {
    redraw(); document.fonts?.load("40px Script").then(() => refit.current());
    const ro = new ResizeObserver(() => { redraw(); refit.current(); });
    ro.observe(pad.current!);
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); };
  }, []);

  const park = () => { const p = pen.current; if (p) { p.dataset.live = ""; p.style.transform = ""; delete p.dataset.live; } };
  const hold = (x: number, y: number) => { const p = pen.current; if (p) { p.dataset.live = "1"; p.style.transform = `translate3d(${x - 15}px,${y - 95}px,0)`; } };
  const at = (e: { clientX: number; clientY: number }) => { const b = cv.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };

  const down = (e: PE) => {
    if (signed || live.current !== null || e.button) return;
    e.preventDefault(); (document.activeElement as HTMLElement)?.blur();
    if (auto) { cancelAnimationFrame(raf.current); setAuto(false); setAutoDone(false); }
    live.current = e.pointerId; cv.current!.setPointerCapture(e.pointerId);
    const [x, y] = at(e); strokes.current.push([[x, y, 3.4]]); hold(x, y); setErr("");
    seg(cv.current!.getContext("2d")!, strokes.current.at(-1)!, 0);
  };
  const move = (e: PE) => {
    if (live.current !== e.pointerId) return;
    const s = strokes.current.at(-1)!, c = cv.current!.getContext("2d")!;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    let add = 0;
    for (const v of evs.length ? evs : [e]) {
      const [x, y] = at(v), l = s.at(-1)!, d = Math.hypot(x - l[0], y - l[1]);
      if (d < 1.2) continue;
      const want = Math.max(2.1, 4.8 - d * 0.16);
      s.push([x, y, l[2] + (want - l[2]) * 0.3]); seg(c, s, s.length - 1); add += d;
    }
    const l = s.at(-1)!; hold(l[0], l[1]);
    if (add) setLen((n) => n + add);
  };
  const up = (e: PE) => { if (live.current === e.pointerId) { live.current = null; park(); } };

  const wipe = () => { cancelAnimationFrame(raf.current); strokes.current = []; setLen(0); setAuto(false); setAutoDone(false); setErr(""); redraw(); park(); };
  const inkIt = () => {
    if (!typed) { setErr("Type your name first."); document.getElementById("name")?.focus(); return; }
    wipe(); setAuto(true);
    const t = txt.current!, b = t.getBoundingClientRect(), o = pad.current!.getBoundingClientRect();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, T = still ? 1 : Math.min(1700, 520 + typed.length * 85), t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / T);
      pad.current?.style.setProperty("--ink", String(k));
      if (!still) hold(b.left - o.left + b.width * (rtl ? 1 - k : k), b.top - o.top + b.height * (0.56 + Math.sin(k * typed.length * 2.6) * 0.14));
      if (k < 1) raf.current = requestAnimationFrame(tick); else { setAutoDone(true); park(); }
    };
    raf.current = requestAnimationFrame(tick);
  };
  const done = () => {
    if (signed) return;
    if (!typed) { setErr("Type your full name first."); document.getElementById("name")?.focus(); return; }
    if (!inked) return setErr("Ink your name first. Go over it with your finger, or tap Ink it for me.");
    setErr(""); setSigned(true); setTimeout(next, 1250);
  };
  const say = signed ? "Signed." : inked ? "That's your signature." : typed ? "Now ink it. Trace the blue, or sign your own way." : "Type your name. It lands here as a stencil.";

  return (
    <section className="card sign">
      <div className="head"><Num>3</Num><h1>Type it. Then ink it.</h1></div>
      <div className="paper" data-open={open || undefined}>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><span>Your waiver</span><b>{open ? "Close" : "Read"}</b></button>
        <div className="fold" data-open={open || undefined} inert={!open}><div><p>The shop's own waiver goes here, word for word. Signing below means you have read it and agree to it.</p></div></div>
      </div>
      <div className="pad" ref={pad} data-signed={signed || undefined} data-auto={auto || undefined} data-rtl={rtl || undefined}>
        <span className="stencil" ref={txt} style={{ fontSize: size }} aria-hidden="true">
          {[...typed].map((c, i) => <span key={i}>{c}</span>)}
          {auto && <span className="over">{typed}</span>}
        </span>
        <span className="base" />
        <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Signature pad" role="img" />
        <img ref={pen} className="pen" src="img/pen.webp" alt="" draggable={false} />
        {signed && <img className="stamp" src="img/done.webp" alt="" />}
      </div>
      <div className="under"><p aria-live="polite">{say}</p>{(len > 0 || autoDone) && !signed && <button type="button" className="quiet" onClick={wipe}>Start over</button>}</div>
      <TextField id="name" label="Your full legal name" size="lg" autoComplete="name" autoCapitalize="words" spellCheck={false} maxLength={60} value={name} disabled={signed}
        onChange={(e) => { setName(e.target.value); if (len || auto) wipe(); setErr(""); }} />
      {err && <Err>{err}</Err>}
      <div className="stack">
        <Button size="lg" variant="secondary" onClick={inkIt} disabled={signed || (auto && !autoDone)}>Ink it for me</Button>
        <Button size="lg" onClick={done}>{signed ? "Signed" : "Sign and continue"}</Button>
      </div>
    </section>
  );
}

/* ---------- 4. Deposit ---------- */
function Deposit({ next }: { next: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="card acid">
      <Toy n="coin" className="corner big" />
      <div className="head"><Num>4</Num><h1>Hold your spot</h1></div>
      <p className="price"><sup>$</sup>80</p>
      <Why label="Why?">It comes off the price on the day. The shop's own refund rule goes here.</Why>
      <Button size="lg" variant="secondary" className="dark" loading={busy} onClick={() => { setBusy(true); setTimeout(next, 900); }}>Pay $80 deposit</Button>
    </section>
  );
}

/* ---------- 5. Booked ---------- */
const CHAT = [["me", "What do I bring?"], ["card", "Photo ID, like a licence or passport. Not a health card."], ["me", "And after?"], ["drop", "Jo's aftercare tips come by text the next day, then again a week later."]];
function Booked() {
  return (
    <>
      <h1 className="hero"><Words>You're</Words> <Toy n="done" className="pop" /> <Words delay={120}>booked in, Sam</Words></h1>
      <section className="ticket">
        <p className="big">Sat 16 Jan</p>
        <p className="big">2:00 pm</p>
        <hr />
        <p className="mid">Piercing with Jo</p>
        <p className="mid">123 Sample Street</p>
      </section>
      <div className="chat">
        {CHAT.map(([w, t], i) => <div key={i} data-me={w === "me" || undefined} style={{ animationDelay: 260 + i * 90 + "ms" }}>{w !== "me" && <span className="disc" data-c={w}><Toy n={w} /></span>}<p>{t}</p></div>)}
      </div>
      <Button size="lg">Open the aftercare sheet</Button>
    </>
  );
}

/* ---------- Artist ---------- */
const DAY = [["1:00", "Lee", "Forearm tattoo", "Ready", "ink"], ["2:00", "Sam", "Nostril piercing", "Needs your review", "acid"], ["3:30", "Kit", "Helix piercing, age 17", "Needs guardian", "acid"], ["5:00", "Christopher-James", "Septum piercing", "Waiting on client", "calm"]];
function Artist() {
  return (
    <>
      <h1 className="hero"><Words>Four today,</Words> <Toy n="card" className="pop wide" /> <Words delay={160}>two need you</Words></h1>
      <div className="pair"><Button size="lg">New link</Button><Button size="lg" variant="secondary" className="dark">Walk-in</Button></div>
      <DecisionInbox decisions={[
        { id: "ana", title: "Did Ana's piercing happen?", detail: "Fri 15 Jan, 4:00 pm. Session done starts the aftercare texts.", primary: "Session done", secondary: "Didn't happen" },
        { id: "kit", title: "Is Kit's guardian here?", detail: "Kit is 17. The guardian has to be in the room.", primary: "Guardian present", secondary: "Not yet", collapsed: true },
      ]} />
      <section className="card day">
        <h2>Saturday</h2>
        {DAY.map(([t, n, p, s, c]) => <div className="row" key={n}><time>{t}</time><div><b>{n}</b><p>{p}</p></div><span className="chip" data-c={c}>{s}</span></div>)}
      </section>
    </>
  );
}

function App({ start }: { start: Save }) {
  const [view, setView] = useState(start.view ?? "client"), [step, setStep] = useState(start.step ?? 1);
  const [dob, setDob] = useState(start.dob ?? ["", "", ""]), [health, setHealth] = useState(start.health ?? {}), [note, setNote] = useState(start.note ?? ""), [name, setName] = useState(start.name ?? "");
  const main = useRef<HTMLElement>(null), first = useRef(true);
  const now = useRef<Save>({}); now.current = { view, step, dob, health, note, name };
  useEffect(() => { (window as any).claude?.hot?.snapshot?.(() => now.current); }, []);
  useEffect(() => { if (first.current) { first.current = false; return; } scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }, [step, view]);
  const go = (n: number) => () => setStep(n);
  const reset = () => { setDob(["", "", ""]); setHealth({}); setNote(""); setName(""); setStep(1); setView("client"); };
  const dark = view === "client" && step === 5;
  useEffect(() => { document.documentElement.toggleAttribute("data-night", dark); }, [dark]);
  return (
    <>
      <div className="demo">
        <SegmentedControl aria-label="Which side to look at" size="sm" value={view} onChange={setView} options={[{ value: "client", label: "Client" }, { value: "artist", label: "Artist" }]} />
        <p>Sample. Nothing is saved, sent or charged.</p>
        <button type="button" onClick={reset}>Start again</button>
      </div>
      <header><b>Sample Studio</b>{view === "artist" ? <span>Jo</span> : step < 5 ? <span className="steps"><i className="sr">Step {step} of 4</i>{[1, 2, 3, 4].map((i) => <i key={i} aria-hidden="true" data-s={i < step ? "done" : i === step ? "now" : undefined} />)}</span> : null}</header>
      <main ref={main} tabIndex={-1} key={view + step} data-step={view === "client" ? step : "artist"}>
        {view === "artist" ? <Artist /> : step === 1 ? <Open dob={dob} setDob={setDob} next={go(2)} /> : step === 2 ? <Health a={health} setA={setHealth} note={note} setNote={setNote} next={go(3)} /> : step === 3 ? <Sign name={name} setName={setName} next={go(4)} /> : step === 4 ? <Deposit next={go(5)} /> : <Booked />}
      </main>
    </>
  );
}
const boot = (d: any) => createRoot(document.getElementById("root")!).render(<App start={d ?? {}} />);
const hot = (window as any).claude?.hot;
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
