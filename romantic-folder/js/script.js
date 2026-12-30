(() => {
  const $ = s => document.querySelector(s);
  const body = document.body, stage = $('.stage'), rig = $('.rig'), letter = $('.letter'), dock = $('.dock'), fx = $('.fx'), toastEl = $('.toast');
  const paperBtn = $('#paper'), hit = $('.hit');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- เครื่องยนต์แอนิเมชัน ----------
     แต่ละชิ้นจำท่าปัจจุบันเป็นตัวเลข แล้ว move() สร้าง keyframe ถี่ ๆ ให้ compositor เล่นเอง
     extra(t) คือแรงแกว่งที่บวกเพิ่มระหว่างทาง ต้องเป็น 0 ที่ปลายทั้งสองข้าง */
  const REST = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 };
  const parts = {
    rig: rig, cover: $('.cover'), letter: letter, top: $('.flap-top'), bottom: $('.flap-bottom'),
  };
  const now = {};
  const live = new Set();
  const css = p => `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg) scale(${p.s})`;

  function play(el, frames, opts) {
    const a = el.animate(frames, opts);
    live.add(a);
    a.finished.catch(() => {}).then(() => live.delete(a));    // บางชิ้นเล่นคู่ขนานโดยไม่มีใคร await จึงต้องรับ AbortError ไว้ตรงนี้
    return a.finished;
  }
  function move(name, to, ms = 0, ease = inOut, extra = () => ({})) {
    const from = now[name] || REST, end = now[name] = { ...REST, ...to };
    parts[name].style.transform = css(end);
    if (!ms || calm.matches) return;
    const n = Math.ceil(ms / 24);
    return play(parts[name], Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, e = ease(t), add = extra(t), p = {};
      for (const k in REST) p[k] = from[k] + (end[k] - from[k]) * e + (add[k] || 0);
      return { transform: css(p) };
    }), { duration: ms });
  }
  // ใช้แอนิเมชันเปล่าแทน setTimeout เพื่อให้ปุ่ม "เริ่มใหม่" ยกเลิกได้ด้วย
  const wait = ms => calm.matches ? null : play(stage, [{ opacity: 1 }, { opacity: 1 }], ms);

  const inOut = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const out = t => 1 - (1 - t) ** 3;
  const arc = t => Math.sin(t * Math.PI);
  const wave = t => Math.sin(t * Math.PI * 2);
  const swing = t => t < .8 ? (t / .8) ** 2 : 1 - .05 * Math.sin((t - .8) * 5 * Math.PI);      // ฝาแฟ้มหล่นตามน้ำหนักแล้วกระดอนนิดหนึ่ง
  const pull = t => t < .24 ? .08 * out(t / .24) : .08 + .92 * inOut((t - .24) / .76);         // ฝืดก่อน แล้วค่อยลื่นออก
  const unfold = t => { const q = t ** 1.5; return 1 - Math.abs((1 - q) ** 3 * Math.cos(q * 6)); }; // กระดาษคลี่แล้วเด้งแตะโต๊ะ

  /* ---------- ท่าต่าง ๆ คำนวณจากขนาดจอจริง ---------- */
  function poses() {
    const vw = document.documentElement.clientWidth, free = innerHeight - dock.offsetHeight;
    const u = rig.offsetWidth / 300, cx = rig.offsetLeft + 150 * u, cy = rig.offsetTop + 102 * u;
    const LW = letter.offsetWidth, LH = letter.offsetHeight;
    const mid = 89 * u;                                   // กึ่งกลางของแฟ้มตอนกางออก วัดจากกึ่งกลางแฟ้มตอนปิด
    const k = Math.min(1.14, (free - 28) / (434 * u), (vw - 20) / (300 * u));
    const s = Math.min(248 * u / LW, 146 * u / (LH / 3)), h = LH / 3 * s;
    const tilt = -10, rad = tilt * Math.PI / 180, readY = Math.max(24 + LH / 2, free / 2), z = 24;
    return {
      u, pageHeight: readY + LH / 2 + dock.offsetHeight + 20,
      rigOpen: { x: vw / 2 - cx, y: free / 2 - mid * k - cy, rx: 13, s: k },
      rigRead: { x: vw / 2 + mid * k * Math.sin(rad) - cx, y: readY - mid * k * Math.cos(rad) - cy, rz: tilt, s: k },
      tucked: { y: -70 * u + h / 2, z: 3, s },
      drawn: { y: -h / 2 - 46 * u, z: 5, rz: 2.5, s },
      read: { y: mid, z, rz: -tilt, s: (1400 - z * k) / 1400 / k },
    };
  }
  const SHUT = { z: 12 }, OPEN = { z: 12, rx: -180 }, TOP = { z: 1.2, rx: -180 }, BOTTOM = { z: .6, rx: 180 };

  // ความสูงจดหมายต้องลงตัวกับเส้นบรรทัดทั้งสามตอน (จอแคบมากข้อความอาจตัดเป็นสองบรรทัด)
  function fit() {
    const rule = parseFloat(getComputedStyle($('.text')).lineHeight);
    document.documentElement.style.setProperty('--rows', Math.ceil($('.text').offsetHeight / rule / 3) * 3);
  }
  // วางทุกชิ้นให้ตรงกับสถานะปัจจุบันทันที ใช้ตอนโหลด หมุนจอ และจบแต่ละฉาก
  function settle() {
    fit();
    const P = poses(), st = body.dataset.state, read = st === 'letter';
    move('rig', st === 'desk' ? {} : read ? P.rigRead : P.rigOpen);
    move('cover', st === 'desk' ? SHUT : OPEN);
    move('letter', read ? P.read : P.tucked);
    move('top', read ? {} : TOP);
    move('bottom', read ? {} : BOTTOM);
    stage.style.minHeight = read ? P.pageHeight + 'px' : '';
  }
  function setState(s) {
    body.dataset.state = s;
    paperBtn.textContent = s === 'letter' ? 'เก็บกระดาษเข้าแฟ้ม' : 'หยิบกระดาษออกมา';
  }

  /* ---------- ฉาก ---------- */
  async function lift() {
    const P = poses(), u = P.u;
    setState('open');
    await move('rig', { y: -30 * u, rz: -2, s: 1.03 }, 480, out);
    await move('rig', P.rigOpen, 820, inOut, t => ({ rz: arc(t) * 1.6 }));
    const r = rig.getBoundingClientRect();
    setTimeout(() => sparkle(r.left + r.width / 2, r.top + r.height * .3, 12, r.width * .5), 520);
    await move('cover', OPEN, 1250, swing);
    await wait(220);
  }
  async function takeOut() {
    const P = poses(), u = P.u;
    await move('letter', P.drawn, 1550, pull, t => ({ rz: wave(t) * -1.5, x: wave(t) * 2 * u }));
    move('top', { ...TOP, rx: -171 }, 1150, inOut, t => ({ rx: arc(t) * 9 }));
    move('rig', P.rigRead, 1150);
    await move('letter', P.read, 1150, inOut, t => ({ z: arc(t) * 110, x: arc(t) * 10 * u, ry: arc(t) * -13, rx: arc(t) * 9, rz: wave(t) * 4 }));
    move('top', {}, 1050, unfold);
    await wait(480);
    await move('bottom', {}, 1050, unfold);
    setState('letter');
    stage.style.minHeight = P.pageHeight + 'px';
    letter.focus({ preventScroll: true });
    const r = letter.getBoundingClientRect();
    sparkle(r.left + r.width / 2, r.top + r.height * .3, 10, r.width * .55);
  }
  async function putBack() {
    if (scrollY > 0) { scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); await wait(420); }
    const P = poses(), u = P.u;
    setState('open');
    await wait(260);
    move('bottom', BOTTOM, 620);
    await wait(300);
    await move('top', TOP, 680);
    move('rig', P.rigOpen, 900);
    await move('letter', P.drawn, 900, inOut, t => ({ z: arc(t) * 150, ry: arc(t) * 10, x: arc(t) * -10 * u }));
    await move('letter', P.tucked, 850, inOut, t => ({ rz: wave(t) * 1.2 }));
  }
  async function shut() {
    const u = poses().u;
    await move('cover', SHUT, 900, inOut);
    setState('desk');
    await move('rig', {}, 720, inOut, t => ({ y: arc(t) * -10 * u, rz: arc(t) * -1.5 }));
    hit.focus({ preventScroll: true });
  }

  let scene = 0;
  async function perform(...steps) {
    if ('busy' in body.dataset) return;
    const id = ++scene;
    body.dataset.busy = '';
    try { for (const step of steps) await step(); }
    catch (e) { if (e.name !== 'AbortError') throw e; }     // ถูก "เริ่มใหม่" ยกเลิกกลางทาง
    finally { if (id === scene) { delete body.dataset.busy; settle(); } }
  }
  async function restart() {
    const id = ++scene;
    [...live].forEach(a => a.cancel());
    body.dataset.busy = '';
    if (body.dataset.state !== 'desk' && !calm.matches) await stage.animate([{ opacity: 1 }, { opacity: 0 }], 260).finished;
    if (id !== scene) return;
    scrollTo(0, 0);
    setState('desk'); settle();
    body.classList.remove('intro'); void body.offsetWidth; body.classList.add('intro');
    delete body.dataset.busy;
    perform(intro);
  }
  const intro = async () => {
    if (calm.matches) return;
    const u = poses().u;
    now.rig = { ...REST, y: -90 * u, rz: 4, s: 1.22 };
    play(stage, [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], 800);
    await wait(420);
    await move('rig', {}, 820, t => 1 - Math.abs((1 - t) ** 2.4 * Math.cos(t * 5)));
  };

  const state = () => body.dataset.state;
  paperBtn.onclick = () => state() === 'letter' ? perform(putBack) : perform(takeOut);
  const close = () => state() === 'letter' ? perform(putBack, shut) : state() === 'open' && perform(shut);
  $('#close').onclick = close;
  $('#restart').onclick = restart;
  // รับคลิกที่ทั้งแฟ้ม ไม่ผูกกับ .hit เพราะฝาที่เผยออยู่ลอยมาบังปุ่มได้ (.hit มีไว้ให้คีย์บอร์ดและโปรแกรมอ่านจอ)
  rig.onclick = e => {
    if (state() === 'desk') perform(lift, takeOut);
    else if (state() === 'open') perform(e.target.closest('.letter') ? takeOut : shut);
  };
  addEventListener('keydown', e => e.key === 'Escape' && close());
  addEventListener('resize', () => 'busy' in body.dataset || settle());

  document.querySelectorAll('.folder').forEach(f => f.onclick = () => {
    const r = +getComputedStyle(f).getPropertyValue('--r').replace('deg', '');
    if (!calm.matches) f.animate([0, -2.5, 2, -1.2, 0].map(d => ({ transform: `rotate(${r + d}deg)` })), { duration: 480, easing: 'ease-out' });
    toast('ยังไม่ใช่แฟ้มนี้นะ ลองเปิดแฟ้มสีชมพูดู');
  });

  /* ---------- หัวใจลอย / ประกาย ---------- */
  const HEARTS = ['#e27f93', '#c4566e', '#f4b3be', '#ffdfe2', '#a83a55'];
  function spawn(icon, size, fill, frames, opts) {
    if (fx.childElementCount > 90) return;
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.innerHTML = `<use href="#${icon}"/>`;
    el.setAttribute('width', size); el.setAttribute('height', size); el.setAttribute('fill', fill);
    fx.append(el);
    el.animate(frames, { fill: 'both', ...opts }).finished.then(() => el.remove());
  }
  function hearts(x, y, n = 9) {
    for (let i = 0; i < (calm.matches ? 1 : n); i++) {
      const size = rand(14, 34), dx = rand(-70, 70), up = calm.matches ? 40 : rand(190, 420), w = rand(10, 26), tilt = rand(-24, 24);
      const at = (t, s, o) => ({ offset: t, opacity: o, transform: `translate(${x - size / 2 + dx * t + Math.sin(t * 7) * w}px,${y - size / 2 - up * t}px) rotate(${tilt * Math.cos(t * 6)}deg) scale(${s})` });
      spawn('heart', size, HEARTS[i % 5], [at(0, .2, 0), at(.12, 1.15, 1), at(.3, 1, 1), at(.5, 1, 1), at(.75, .95, .9), at(1, .7, 0)], { duration: rand(1900, 3200), delay: i * 60, easing: 'cubic-bezier(.2,.6,.5,1)' });
    }
  }
  function sparkle(x, y, n, spread) {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) {
      const size = rand(9, 24), a = rand(0, 6.28), d = rand(.3, 1) * spread, px = x + Math.cos(a) * d - size / 2, py = y + Math.sin(a) * d * .7 - size / 2;
      spawn('spark', size, i % 3 ? '#fff3d6' : '#ffd9de', [
        { opacity: 0, transform: `translate(${px}px,${py}px) scale(0)` },
        { opacity: 1, transform: `translate(${px}px,${py - 8}px) scale(1) rotate(30deg)`, offset: .4 },
        { opacity: 0, transform: `translate(${px}px,${py - 22}px) scale(0) rotate(80deg)` }], { duration: rand(700, 1300), delay: rand(0, 500) });
    }
  }
  document.querySelectorAll('[data-heart]').forEach(b => b.onclick = () => {
    const r = b.getBoundingClientRect(); hearts(r.left + r.width / 2, r.top + r.height * .4);
  });

  $('.petals').innerHTML = Array.from({ length: 11 }, () => {
    const t = rand(13, 23);
    return `<i style="--l:${rand(-5, 98)}%;--w:${rand(12, 23)}px;--t:${t}s;--d:-${rand(0, t)}s;--s:${rand(2.2, 4)}s;--dx:${rand(-60, 110)}px;--r:${rand(-260, 260)}deg"><svg><use href="#petal"/></svg></i>`;
  }).join('');

  /* ---------- แชร์ / คัดลอก ---------- */
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('on'), 3200);
  }
  const url = location.href.split('#')[0];
  async function copy(done) {
    try { await navigator.clipboard.writeText(url); }
    catch {                                                  // เบราว์เซอร์ในแอปแชตบางตัวไม่มี Clipboard API
      const t = Object.assign(document.createElement('textarea'), { value: url, readOnly: true });
      t.style.cssText = 'position:fixed;opacity:0'; body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove();
      if (!ok) return toast('คัดลอกอัตโนมัติไม่ได้ ลิงก์คือ ' + url);
    }
    toast(done);
  }
  $('#copy').onclick = () => copy('คัดลอกลิงก์แล้ว');
  $('#share').onclick = async () => {
    const fallback = () => copy('เครื่องนี้แชร์ตรงไม่ได้ คัดลอกลิงก์ให้แล้ว');
    if (!navigator.share) return fallback();
    try { await navigator.share({ title: document.title, text: 'มีแฟ้มหนึ่งอยากให้ลองเปิดดูนะ ♡', url }); }
    catch (e) { if (e.name !== 'AbortError') fallback(); }
  };

  settle();
  document.fonts.ready.then(() => 'busy' in body.dataset ? fit() : settle());
  perform(intro);
})();
