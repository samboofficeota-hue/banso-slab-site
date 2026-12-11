/**
 * トップの「問いが生まれつづける」セクション
 *
 * 1. オープニング：一行の問いが現れ、だんだん速く、画面を埋め尽くす
 * 2. 落ち着く：問いは薄くなって横に流れつづけ、中央にエスラボの名前とビジョン
 * 3. タイプ表示：問いが一つずつカタカタと打たれては消え、入れ替わっていく
 *
 * 問いのデータは /data/questions.json（{"questions": ["…", …]}）。
 * 差し替えたいときは、このファイルを入れ替えるだけでよい。
 */
(() => {
  'use strict';

  const DATA_URL = '/data/questions.json';
  const FALLBACK = [
    'どうしたら、もっと高くジャンプできるんだろう？',
    '人はなぜ、夢を見るんだろう？',
    '音楽は、なぜ世界中で愛されているんだろう？',
    '同じ時間なのに、短く感じたり長く感じたりするのはなぜ？',
    'どこでもドアって、作れるのかな？',
    '人が思う「しあわせ」って何だろう？'
  ];

  // オープニングの時間配分（ミリ秒）
  const FIRST_STEPS = [250, 950, 1500, 1950, 2300]; // 最初の数本は一つずつ、ゆっくり
  const FLOOD_START = 2500;   // ここから一気に埋め尽くす
  const FLOOD_LEN = 1700;
  const HOLD = 700;           // 埋め尽くしたまま見せる時間

  // タイプ表示の速さ（ミリ秒）
  const TYPE_MIN = 55, TYPE_JITTER = 75, TYPE_PUNCT = 180;
  const HOLD_TYPED = 2600, ERASE = 22, BETWEEN = 380;

  const root = document.documentElement;
  const sec = document.querySelector('.qtop');
  if (!sec) { root.classList.remove('is-intro'); return; }

  const wall = sec.querySelector('.qwall');
  const textEl = sec.querySelector('.qtype__text');
  const skipBtn = sec.querySelector('.qskip');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let questions = [];
  let settled = false;
  let paused = false;
  let introTimers = [];
  let lastWidth = 0;

  const shuffle = (a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const whileVisible = async () => { while (paused) await wait(250); };

  /* ---------------- 問いの壁をつくる ---------------- */
  function buildWall() {
    wall.textContent = '';
    const vw = sec.clientWidth;
    const vh = sec.clientHeight;
    lastWidth = vw;

    // カードの大きさ（全カード共通）。行の高さ＝カードの高さ＋縦のすき間
    const small = vw < 600;
    const card = small
      ? { w: 176, h: 88, fs: 11, pad: '10px', gap: 16 }
      : { w: 192, h: 96, fs: 12, pad: '12px', gap: 24 };
    const rowH = card.h + card.gap;
    wall.style.setProperty('--row-h', rowH + 'px');
    wall.style.setProperty('--chip-w', card.w + 'px');
    wall.style.setProperty('--chip-h', card.h + 'px');
    wall.style.setProperty('--chip-fs', card.fs + 'px');
    wall.style.setProperty('--chip-pad', card.pad);
    wall.style.setProperty('--chip-gap', card.gap + 'px');

    const rows = Math.ceil(vh / rowH) + 1;
    const pool = shuffle(questions.map((q, i) => ({ q, i })));
    let k = 0;
    const next = () => pool[k++ % pool.length];

    for (let r = 0; r < rows; r++) {
      const row = document.createElement('div');
      row.className = 'qrow' + (r % 2 ? ' is-rev' : '');
      const track = document.createElement('div');
      track.className = 'qtrack';
      track.style.marginLeft = -Math.round(Math.random() * (card.w + card.gap)) + 'px'; // 行ごとに少しずらす
      row.appendChild(track);
      wall.appendChild(row);

      // 1周ぶん：画面幅より長くなるまで問いを並べる
      const first = [];
      let guard = 0;
      while (track.scrollWidth < vw + 240 && guard++ < 40) {
        const { q, i } = next();
        const chip = document.createElement('span');
        chip.className = 'qchip';
        chip.dataset.i = i;
        chip.textContent = q;
        track.appendChild(chip);
        first.push(chip);
      }
      // 2周目（ループ用の複製）
      first.forEach((c) => track.appendChild(c.cloneNode(true)));

      const half = track.scrollWidth / 2;
      const speed = small ? 14 : 20; // px/秒
      track.style.setProperty('--dur', Math.round(half / speed) + 's');
    }
  }

  /* ---------------- オープニング ---------------- */
  function playIntro() {
    const chips = Array.from(wall.querySelectorAll('.qchip'));
    const rect = sec.getBoundingClientRect();
    const cx = rect.width / 2, cy = rect.height / 2;

    const onScreen = chips.filter((c) => {
      const b = c.getBoundingClientRect();
      return b.right > rect.left && b.left < rect.right && b.bottom > rect.top && b.top < rect.bottom;
    });

    // 最初の一本は中央の近く、あとはばらばらに
    const dist = (c) => {
      const b = c.getBoundingClientRect();
      return Math.hypot(b.left + b.width / 2 - rect.left - cx, b.top + b.height / 2 - rect.top - cy);
    };
    const near = onScreen.slice().sort((a, b) => dist(a) - dist(b)).slice(0, 8);
    const firstChip = near[Math.floor(Math.random() * near.length)];
    const order = [firstChip, ...shuffle(onScreen.filter((c) => c !== firstChip))];

    order.forEach((chip, n) => {
      let t;
      if (n < FIRST_STEPS.length) {
        t = FIRST_STEPS[n];
      } else {
        const p = (n - FIRST_STEPS.length) / Math.max(1, order.length - FIRST_STEPS.length);
        t = FLOOD_START + FLOOD_LEN * Math.pow(p, 0.62); // だんだん速く
      }
      introTimers.push(setTimeout(() => chip.classList.add('is-on'), t));
    });

    introTimers.push(setTimeout(settle, FLOOD_START + FLOOD_LEN + HOLD));
  }

  /* ---------------- 落ち着いた状態へ ---------------- */
  function settle() {
    if (settled) return;
    settled = true;
    introTimers.forEach(clearTimeout);
    introTimers = [];
    wall.querySelectorAll('.qchip').forEach((c) => c.classList.add('is-on'));
    sec.classList.add('is-settled');
    root.classList.remove('is-intro');
    skipEvents.forEach((ev) => window.removeEventListener(ev, settle, skipOpts));
    startTyping();
  }

  const skipEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const skipOpts = { passive: true };

  /* ---------------- カタカタ入れ替わる問い ---------------- */
  function lightChips(i) {
    wall.querySelectorAll('.qchip.is-lit').forEach((c) => c.classList.remove('is-lit'));
    if (i == null) return;
    wall.querySelectorAll('.qchip[data-i="' + i + '"]').forEach((c) => c.classList.add('is-lit'));
  }

  async function startTyping() {
    const items = questions.map((q, i) => ({ q, i }));
    let order = shuffle(items);
    let k = 0;

    for (;;) {
      if (k >= order.length) { order = shuffle(items); k = 0; }
      const { q, i } = order[k++];
      await whileVisible();
      lightChips(i);

      if (reduce) {
        textEl.textContent = q;
        await wait(4200);
        continue;
      }

      const chars = Array.from(q);
      textEl.textContent = '';
      for (let n = 0; n < chars.length; n++) {
        await whileVisible();
        textEl.textContent += chars[n];
        const punct = /[、。？！?!」]/.test(chars[n]);
        await wait(TYPE_MIN + Math.random() * TYPE_JITTER + (punct ? TYPE_PUNCT : 0));
      }
      await wait(HOLD_TYPED);
      lightChips(null);
      for (let n = chars.length; n > 0; n--) {
        await whileVisible();
        textEl.textContent = chars.slice(0, n - 1).join('');
        await wait(ERASE);
      }
      await wait(BETWEEN);
    }
  }

  /* ---------------- 見えていないときは止める ---------------- */
  function setPaused(v) {
    paused = v;
    sec.classList.toggle('is-paused', v);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => setPaused(!e.isIntersecting || document.hidden)))
      .observe(sec);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPaused(true);
    else setPaused(sec.getBoundingClientRect().bottom <= 0);
  });

  /* ---------------- 画面幅が変わったら並べ直す ---------------- */
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (Math.abs(sec.clientWidth - lastWidth) < 60) return; // スマホのアドレスバー伸縮は無視
      buildWall();
      if (settled) wall.querySelectorAll('.qchip').forEach((c) => c.classList.add('is-on'));
    }, 200);
  });

  /* ---------------- はじめる ---------------- */
  function init(list) {
    questions = (Array.isArray(list) && list.length ? list : FALLBACK).filter(Boolean);
    buildWall();

    // ページの途中から開いたとき（#news など）や、動きを減らす設定のときはオープニングを省く
    const deepLink = location.hash && location.hash !== '#questions';
    if (reduce || deepLink || window.scrollY > 10) { settle(); return; }

    skipEvents.forEach((ev) => window.addEventListener(ev, settle, skipOpts));
    if (skipBtn) skipBtn.addEventListener('click', settle);
    requestAnimationFrame(() => requestAnimationFrame(playIntro));
  }

  // 万一データの読み込みが遅いときも、画面が止まったままにならないように
  const failSafe = setTimeout(() => init(null), 2500);
  fetch(DATA_URL, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => d.questions)
    .catch(() => null)
    .then((list) => {
      if (questions.length) return; // すでにフォールバックで開始済み
      clearTimeout(failSafe);
      init(list);
    });
})();
