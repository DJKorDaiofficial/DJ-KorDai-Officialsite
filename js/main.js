/* DJ KorDai Official Site — main script */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function store(kind) { try { return window[kind]; } catch (e) { return null; } }

  /* =======================================================
     Japanese line breaks: wrap only between phrases (文節), never inside a word.
     The browser splits the words (Intl.Segmenter); particles and endings join the word before them,
     a <wbr> goes between phrases, and the page uses word-break:keep-all (class "jw" on <html>).
     Without Intl.Segmenter nothing changes and the browser wraps as usual.
     ======================================================= */
  var seg = null;
  try { if (window.Intl && Intl.Segmenter) seg = new Intl.Segmenter('ja', { granularity: 'word' }); } catch (e) {}
  if (seg) root.classList.add('jw');
  var JP = /[\u3040-\u30ff\u3400-\u9fff\uff01-\uff60]/;
  var OPEN = /^[（「『【〈《［｛(\[“※]/, CBR = /^[）」』】〉》］｝)\]”]/, CLOSE = /^[、。，．！？!?…‥・〜～：:；;♪／\/]/;
  // inside a phrase the browser may still break next to a bracket: a word joiner (U+2060) holds them together
  var JOIN_BEFORE = /([^\s])(?=[（「『【〈《［｛(\[“])/g, JOIN_AFTER = /([）」』】〉》］｝)\]”])(?=[^\s）」』】〉》］｝)\]”、。，．！？!?…‥・])/g;
  function kindOf(w) {
    if (/^\s/.test(w)) return 'sp';
    if (OPEN.test(w)) return 'open';
    if (CBR.test(w)) return 'cbr';  // closing bracket: a particle right after it stays with it
    if (CLOSE.test(w)) return 'close';
    if (w === 'ご' || w === 'お' || w === '御') return 'pre';
    if (/^[\u3041-\u309f]+$/.test(w)) return 'hira';
    return 'word'; // kanji, katakana, latin, numbers
  }
  // prev: what came just before this text (it may continue a sentence from another element)
  function phrases(text, prev) {
    var out = [], cur = '', first = false;
    var it = seg.segment(text)[Symbol.iterator](), r;
    while (!(r = it.next()).done) {
      var w = r.value.segment, k = kindOf(w), brk = false;
      if (prev) {
        if (k === 'word' || k === 'pre' || k === 'open') brk = prev === 'hira' || prev === 'close' || prev === 'cbr' || prev === 'sp';
        else if (k === 'hira') brk = prev === 'close' || prev === 'sp';
      }
      if (brk) { if (cur) out.push(cur); else first = true; cur = ''; }
      cur += w; prev = k;
    }
    if (cur) out.push(cur);
    out = out.map(function (part) { return part.replace(JOIN_BEFORE, '$1⁠').replace(JOIN_AFTER, '$1⁠'); });
    return { parts: out, first: first, last: prev };
  }
  function jpWrap(el) {
    if (!seg || !el) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || p.closest('script,style,svg,textarea,.navi-text,[data-jw="off"]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    var prev = null;
    nodes.forEach(function (node) {
      var t = node.nodeValue;
      if (!t || !/\S/.test(t)) { if (t) prev = 'sp'; return; }
      if (!JP.test(t)) { prev = /\s$/.test(t) ? 'sp' : 'word'; return; }
      var res = phrases(t, prev);
      prev = res.last;
      if (res.parts.length < 2 && !res.first) return;
      var frag = document.createDocumentFragment();
      if (res.first) frag.appendChild(document.createElement('wbr'));
      res.parts.forEach(function (part, i) {
        if (i) frag.appendChild(document.createElement('wbr'));
        frag.appendChild(document.createTextNode(part));
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  /* =======================================================
     data
     ======================================================= */
  var BGM = [
    { file: 'tracks/quintessence.mp3', title: 'QUINTESSENCE', tags: ['戦闘'], dur: '2:09', note: 'ピアノ＋弦楽四重奏', isNew: true },
    { file: 'tracks/oikaze.mp3', title: '追い風の布陣', tags: ['戦闘'], dur: '2:12', note: 'SRPG戦闘曲', isNew: true },
    { file: 'tracks/tsumujikaze.mp3', title: 'つむじ風の陣', tags: ['戦闘'], dur: '2:15', note: 'SRPG戦闘曲', isNew: true },
    { file: 'tracks/kibou.mp3', title: '希望への戦い', tags: ['戦闘'], dur: '2:06', note: 'SRPG戦闘曲', isNew: true },
    { file: 'tracks/senka.mp3', title: '戦火の鼓動', tags: ['戦闘'], dur: '2:03', note: 'SRPG戦闘曲', isNew: true },
    { file: 'tracks/t1.mp3', title: '仲間と共に立ち向かえ', tags: ['戦闘'], dur: '2:41' },
    { file: 'tracks/t2.mp3', title: '湖上の戦線', tags: ['戦闘'], dur: '2:40' },
    { file: 'tracks/t3.mp3', title: 'Battle', tags: ['戦闘'], dur: '4:12' },
    { file: 'tracks/t6.mp3', title: '古の大平原', tags: ['戦闘'], dur: '6:01' },
    { file: 'tracks/t7.mp3', title: '草原', tags: ['戦闘'], dur: '2:38' },
    { file: 'tracks/t4.mp3', title: '世界樹を蹂躙す異形の怪物たち', tags: ['ボス戦'], dur: '2:54' },
    { file: 'tracks/t5.mp3', title: '現る未来と古の異形達', tags: ['ボス戦'], dur: '6:14' },
    { file: 'tracks/t8.mp3', title: '潮風香る花園', tags: ['フィールド'], dur: '2:00' },
    { file: 'tracks/t10.mp3', title: '水と魔法の世界 そしてサイハテ', tags: ['回想', 'フィールド'], dur: '3:00' },
    { file: 'tracks/t9.mp3', title: '夕空', tags: ['情景'], dur: '2:10', note: '歌唱：要柳まゆ' }
  ];
  var PIANO = [
    { file: 'tracks/piano/01-federstrich.mp3', title: 'Federstrich', dur: '2:59' },
    { file: 'tracks/piano/02-flaschenpost.mp3', title: 'Flaschenpost', dur: '3:07' },
    { file: 'tracks/piano/03-flugelschlag.mp3', title: 'Flügelschlag', dur: '2:45' },
    { file: 'tracks/piano/04-funkenschlag.mp3', title: 'Funkenschlag', dur: '2:57' },
    { file: 'tracks/piano/05-schneeglockchen.mp3', title: 'Schneeglöckchen', dur: '4:09' },
    { file: 'tracks/piano/06-seiltanz.mp3', title: 'Seiltanz', dur: '2:11' },
    { file: 'tracks/piano/07-sonnenlauf.mp3', title: 'Sonnenlauf', dur: '2:33' },
    { file: 'tracks/piano/08-sternschnuppe.mp3', title: 'Sternschnuppe', dur: '2:25' },
    { file: 'tracks/piano/09-windharfe.mp3', title: 'Windharfe', dur: '2:21' },
    { file: 'tracks/piano/10-tsumujikaze-piano.mp3', title: 'つむじ風の布陣 Pianosolo ver.', dur: '2:18' },
    { file: 'tracks/piano/11-kibou-piano.mp3', title: '希望への戦い Pianosolo ver.', dur: '2:04' },
    { file: 'tracks/piano/12-senka-piano.mp3', title: '戦火の鼓動 Pianosolo ver.', dur: '2:08' },
    { file: 'tracks/piano/13-oikaze-piano.mp3', title: '追い風の布陣 Pianosolo ver.', dur: '2:12' }
  ];
  var ALBUM = 'DJ KorDai Pianosolo Collection Vol.1';
  var VIDEOS = [
    { id: 'mvpv', tag: 'PV', title: '「MV制作ご依頼募集」PV', sub: 'Music / Movie：DJ KorDai', dur: '1:21', feature: true },
    { id: 'exe', tag: 'MV', title: 'exe', sub: 'Music / Movie：DJ KorDai', dur: '2:59' },
    { id: 'wc', tag: 'MV', title: 'Water Caustics ～The abyss is vitality～', sub: 'Music：にとろらんす vs DJ KorDai ／ Movie：DJ KorDai', dur: '2:29' },
    { id: 'tsb', tag: 'MV', title: 'TERMINAL SINGULARITY_BIRTH', sub: 'Music / Movie：DJ KorDai', dur: '1:49' },
    { id: 'tcw', tag: 'MV', title: 'Techcore WIP MV', sub: 'Music / Movie：DJ KorDai', dur: '0:22' }
  ];

  /* =======================================================
     small decorations
     ======================================================= */
  // hero title: one span per letter, dropped in one after another
  $$('[data-split]').forEach(function (el, li) {
    var txt = el.textContent; el.textContent = '';
    for (var i = 0; i < txt.length; i++) {
      var s = document.createElement('span');
      s.className = 'ch'; s.textContent = txt[i];
      s.style.animationDelay = (0.42 + li * 0.18 + i * 0.055) + 's';
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    }
  });

  // rising bubbles
  if (!reduce) {
    $$('.bubbles').forEach(function (box) {
      var n = +box.getAttribute('data-count') || 12;
      for (var i = 0; i < n; i++) {
        var b = document.createElement('span');
        var size = 5 + Math.random() * 22;
        b.style.width = b.style.height = size.toFixed(1) + 'px';
        b.style.left = (Math.random() * 100).toFixed(1) + '%';
        b.style.setProperty('--dx', ((Math.random() - .5) * 80).toFixed(0) + 'px');
        var d = 9 + Math.random() * 12;
        b.style.animationDuration = d.toFixed(1) + 's';
        b.style.animationDelay = (-Math.random() * d).toFixed(1) + 's';
        box.appendChild(b);
      }
    });
  }

  // reveal on scroll
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (ents) {
    ents.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  function watch(el) { if (io && !reduce) io.observe(el); else el.classList.add('in'); }

  /* =======================================================
     header / menu
     ======================================================= */
  var topbar = $('#topbar');
  var navLinks = $$('.topnav a');
  var menuBtn = $('#menuBtn'), menu = $('#menu');
  function setMenu(open) {
    if (open) {
      menu.hidden = false; menu.classList.remove('closing');
      menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'メニューを閉じる');
      document.body.style.overflow = 'hidden';
    } else if (!menu.hidden) {
      menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'メニューを開く');
      document.body.style.overflow = '';
      if (reduce) { menu.hidden = true; return; }
      menu.classList.add('closing');
      setTimeout(function () { menu.hidden = true; menu.classList.remove('closing'); }, 330);
    }
  }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* =======================================================
     tracks + player
     ======================================================= */
  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  var lists = { bgm: { data: BGM, rows: [], label: 'GAME BGM' }, piano: { data: PIANO, rows: [], label: ALBUM } };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function buildList(key, ol) {
    var L = lists[key];
    L.data.forEach(function (t, i) {
      var li = document.createElement('li');
      li.className = 'track';
      li.dataset.tags = (t.tags || []).join('|');
      var meta = '';
      (t.tags || []).forEach(function (tg) { meta += '<span class="tag">' + esc(tg) + '</span>'; });
      if (t.note) meta += '<span class="note">' + esc(t.note) + '</span>';
      if (t.isNew) meta += '<span class="new">NEW</span>';
      li.innerHTML =
        '<button class="t-hit" type="button" aria-label="再生：' + esc(t.title) + '"></button>' +
        '<span class="t-play" aria-hidden="true">' + ICON_PLAY + '</span>' +
        '<span class="t-no" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="t-main"><span class="t-title">' + esc(t.title) + '</span>' + (meta ? '<span class="t-meta">' + meta + '</span>' : '') + '</div>' +
        '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<span class="t-time">' + t.dur + '</span>' +
        '<div class="t-prog" aria-hidden="true"><i></i></div>';
      li.querySelector('.t-hit').addEventListener('click', function () { play(key, i); });
      ol.appendChild(li);
      L.rows.push(li);
    });
  }
  buildList('bgm', $('#bgmList'));
  buildList('piano', $('#pianoList'));

  var audio = new Audio();
  audio.preload = 'none';
  var cur = null; // { key, i }
  var player = $('#player'), plTitle = $('#plTitle'), plSub = $('#plSub'), plPlay = $('#plPlay'), plIcon = $('#plIcon');
  var plRange = $('#plRange'), plCur = $('#plCur'), plDur = $('#plDur'), plFill = $('#plFill');
  var seeking = false;

  function fmt(s) { if (!isFinite(s) || s < 0) return '0:00'; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function row() { return cur ? lists[cur.key].rows[cur.i] : null; }
  function track() { return cur ? lists[cur.key].data[cur.i] : null; }

  function showPlayer() {
    if (player.hidden) {
      player.hidden = false;
      requestAnimationFrame(function () { root.style.setProperty('--player-h', player.offsetHeight + 'px'); });
    }
  }
  window.addEventListener('resize', function () { if (!player.hidden) root.style.setProperty('--player-h', player.offsetHeight + 'px'); });

  function paintState() {
    var playing = !audio.paused && !audio.ended;
    var r = row();
    if (r) {
      r.classList.toggle('playing', playing);
      r.querySelector('.t-play').innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      r.querySelector('.t-hit').setAttribute('aria-label', (playing ? '一時停止：' : '再生：') + track().title);
    }
    player.classList.toggle('playing', playing);
    plIcon.setAttribute('d', playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4.5v15l13-7.5z');
    plPlay.setAttribute('aria-label', playing ? '一時停止' : '再生');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }

  function clearRow() {
    var r = row(); if (!r) return;
    r.classList.remove('active', 'playing');
    r.querySelector('.t-play').innerHTML = ICON_PLAY;
    r.querySelector('.t-prog i').style.width = '0%';
    r.querySelector('.t-hit').setAttribute('aria-label', '再生：' + track().title);
  }

  function play(key, i) {
    if (cur && cur.key === key && cur.i === i) { toggle(); return; }
    clearRow();
    cur = { key: key, i: i };
    var t = track(), r = row();
    r.classList.add('active');
    audio.src = t.file;
    audio.currentTime = 0;
    var p = audio.play(); if (p && p.catch) p.catch(function () { paintState(); });
    plTitle.textContent = t.title;
    plSub.textContent = key === 'piano' ? ALBUM + '  /  ' + String(i + 1).padStart(2, '0') : 'GAME BGM' + (t.tags ? '  /  ' + t.tags.join('・') : '');
    plDur.textContent = t.dur; plCur.textContent = '0:00';
    setRange(0);
    showPlayer();
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: 'DJ KorDai', album: key === 'piano' ? ALBUM : 'GAME BGM' });
    }
    Navi.onPlay(t.title);
  }
  function toggle() {
    if (!cur) return;
    if (audio.paused) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } else audio.pause();
  }
  function visibleIndex(key, from, dir) {
    var rows = lists[key].rows;
    for (var j = from + dir; j >= 0 && j < rows.length; j += dir) if (!rows[j].classList.contains('hide')) return j;
    return -1;
  }
  function next() { if (!cur) return; var j = visibleIndex(cur.key, cur.i, 1); if (j >= 0) play(cur.key, j); }
  function prev() {
    if (!cur) return;
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    var j = visibleIndex(cur.key, cur.i, -1); if (j >= 0) play(cur.key, j); else audio.currentTime = 0;
  }
  function setRange(ratio) {
    plRange.value = Math.round(ratio * 1000);
    plRange.style.setProperty('--p', (ratio * 100).toFixed(2) + '%');
    plFill.style.width = (ratio * 100).toFixed(2) + '%';
  }

  audio.addEventListener('play', paintState);
  audio.addEventListener('pause', paintState);
  audio.addEventListener('loadedmetadata', function () { plDur.textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', function () {
    if (!cur || !audio.duration) return;
    var ratio = audio.currentTime / audio.duration;
    row().querySelector('.t-prog i').style.width = (ratio * 100).toFixed(2) + '%';
    plCur.textContent = fmt(audio.currentTime);
    if (!seeking) setRange(ratio);
  });
  audio.addEventListener('ended', function () {
    var j = visibleIndex(cur.key, cur.i, 1);
    if (j >= 0) play(cur.key, j); else { audio.currentTime = 0; paintState(); }
  });

  plPlay.addEventListener('click', toggle);
  $('#plNext').addEventListener('click', next);
  $('#plPrev').addEventListener('click', prev);
  plRange.addEventListener('input', function () {
    seeking = true;
    var ratio = plRange.value / 1000;
    plRange.style.setProperty('--p', (ratio * 100) + '%');
    plFill.style.width = (ratio * 100) + '%';
    if (audio.duration) plCur.textContent = fmt(ratio * audio.duration);
  });
  plRange.addEventListener('change', function () {
    if (audio.duration) audio.currentTime = (plRange.value / 1000) * audio.duration;
    seeking = false;
  });
  $('#plClose').addEventListener('click', function () {
    audio.pause(); clearRow(); cur = null;
    audio.removeAttribute('src'); audio.load();
    player.hidden = true; root.style.setProperty('--player-h', '0px');
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', toggle);
      navigator.mediaSession.setActionHandler('pause', toggle);
      navigator.mediaSession.setActionHandler('nexttrack', next);
      navigator.mediaSession.setActionHandler('previoustrack', prev);
    } catch (e) {}
  }

  // filter (game BGM)
  var filterBtns = $$('#filters button');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var tag = btn.dataset.tag;
      lists.bgm.rows.forEach(function (li, k) {
        var hide = tag !== 'all' && li.dataset.tags.split('|').indexOf(tag) === -1;
        li.classList.toggle('hide', hide);
        if (!hide && !reduce && li.animate) {
          li.animate([{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }],
            { duration: 420, delay: k * 18, easing: 'cubic-bezier(.22,.9,.25,1)', fill: 'backwards' });
        }
      });
    });
  });

  $('#albumPlay').addEventListener('click', function () {
    if (cur && cur.key === 'piano' && cur.i === 0) { toggle(); return; }
    play('piano', 0);
    Navi.say({ pose: 'smile', text: 'アルバムを1曲目から流すね！最後まで順番に再生されるよ♪' });
  });

  /* =======================================================
     videos
     ======================================================= */
  var vbox = $('#videos');
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  VIDEOS.forEach(function (v, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'v-card reveal' + (v.feature ? ' feature' : '');
    b.style.setProperty('--d', (i * 0.08) + 's');
    b.setAttribute('aria-label', v.title + 'の映像を再生');
    b.innerHTML =
      '<span class="v-thumb"><img src="video/' + v.id + '.jpg" alt="" loading="lazy" width="1280" height="720">' +
      '<span class="v-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span>' +
      '<span class="v-dur">' + v.dur + '</span></span>' +
      '<span class="v-info"><span class="v-tag">' + v.tag + '</span><span class="v-title">' + esc(v.title) + '</span><span class="v-sub">' + esc(v.sub) + '</span></span>';
    b.addEventListener('click', function () { openVideo(i); });
    if (canHover && !reduce) {
      var timer = null, pv = null;
      b.addEventListener('mouseenter', function () {
        timer = setTimeout(function () {
          pv = document.createElement('video');
          pv.muted = true; pv.playsInline = true; pv.loop = true; pv.preload = 'auto';
          pv.setAttribute('aria-hidden', 'true');
          pv.src = 'video/' + v.id + '.mp4';
          b.querySelector('.v-thumb').appendChild(pv);
          pv.addEventListener('playing', function () { b.classList.add('previewing'); });
          var p = pv.play(); if (p && p.catch) p.catch(function () {});
        }, 380);
      });
      b.addEventListener('mouseleave', function () {
        clearTimeout(timer);
        b.classList.remove('previewing');
        if (pv) { var x = pv; pv = null; setTimeout(function () { x.pause(); x.removeAttribute('src'); x.load(); x.remove(); }, 450); }
      });
    }
    vbox.appendChild(b);
  });

  var vmodal = $('#vmodal'), vmVideo = $('#vmVideo'), lastFocus = null;
  var vmSound = $('#vmSound'), vmSoundLabel = $('#vmSoundLabel');
  // sound on/off for the video player: starts muted, and remembers the choice while the tab is open
  var wantSound = false;
  try { wantSound = sessionStorage.getItem('kordai-vsound') === '1'; } catch (e) {}
  function soundOn() { return !vmVideo.muted && vmVideo.volume > 0; }
  function keepChoice(on) { wantSound = on; try { sessionStorage.setItem('kordai-vsound', on ? '1' : '0'); } catch (e) {} }
  function paintSound() {
    var on = soundOn();
    vmSound.classList.toggle('on', on);
    vmSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    vmSoundLabel.textContent = on ? '音を消す' : '音を出す';
  }
  vmSound.addEventListener('click', function () {
    var on = !soundOn();
    if (on && vmVideo.volume === 0) vmVideo.volume = 1;
    vmVideo.muted = !on; // volumechange does the rest
  });
  vmVideo.addEventListener('volumechange', function () {
    if (vmodal.hidden) return;
    var on = soundOn();
    if (on && !audio.paused) audio.pause(); // don't play the site's music over the video
    if (on !== wantSound) keepChoice(on);
    paintSound();
  });
  function openVideo(i) {
    var v = VIDEOS[i];
    lastFocus = document.activeElement;
    $('#vmTag').textContent = v.tag;
    $('#vmTitle').textContent = v.title;
    $('#vmSub').textContent = v.sub;
    jpWrap($('.vm-cap', vmodal));
    vmVideo.poster = 'video/' + v.id + '.jpg';
    vmVideo.src = 'video/' + v.id + '.mp4';
    vmodal.hidden = false;
    document.body.style.overflow = 'hidden';
    vmVideo.muted = !wantSound;
    if (wantSound && !audio.paused) audio.pause();
    paintSound();
    var p = vmVideo.play();
    if (p && p.catch) p.catch(function () { // sound refused by the browser: play muted instead
      if (!vmVideo.muted) { vmVideo.muted = true; var q = vmVideo.play(); if (q && q.catch) q.catch(function () {}); }
    });
    $('.vm-close', vmodal).focus();
  }
  function closeVideo() {
    if (vmodal.hidden) return;
    vmVideo.pause(); vmVideo.removeAttribute('src'); vmVideo.load();
    vmodal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  $$('[data-close]', vmodal).forEach(function (el) { el.addEventListener('click', closeVideo); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeVideo(); setMenu(false); }
    if (e.key === 'Tab' && !vmodal.hidden) { // keep focus inside the dialog
      var f = [vmVideo, vmSound, $('.vm-close', vmodal)], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); f[0].focus(); }
    }
  });

  $$('.reveal').forEach(watch);

  /* =======================================================
     navigator (MIMIMON wipe)
     ======================================================= */
  var Navi = (function () {
    var LINES = {
      music: [
        { pose: 'point', text: 'ここでは曲が聴けるよ！再生ボタンを押すと、画面の下のプレイヤーで流れるからね♪' },
        { pose: 'talk', text: 'ゲームBGMはジャンルで絞り込めるよ。NEWが付いているのは新しく増えた曲だよ！' }
      ],
      album: [
        { pose: 'smile', text: 'ピアノソロのアルバムもあるよ。「アルバムを通して聴く」で1曲目から順番に流れるよ。' }
      ],
      video: [
        { pose: 'wave', text: '映像（MV）も作ってるよ！カードを押すと大きな画面で再生できるよ。' },
        { pose: 'talk', text: '再生は音無しで始まるよ。「音を出す」を押すと曲も一緒に聴けるからね♪' }
      ],
      about: [
        { pose: 'talk', text: '制作スタイルの紹介だよ。曲はAIを使わずに、手打ちと生演奏で作ってるんだって！' }
      ],
      price: [
        { pose: 'point', text: '料金の目安だよ。曲も映像も1万円から！映像のご依頼はXのDMだけで受け付けてるよ。' }
      ],
      contact: [
        { pose: 'wave', text: 'ご依頼・お問い合わせはここから！XのDMなら曲も映像もOK、ココナラは曲のご依頼だけだよ。' }
      ],
      idle: [
        { pose: 'smile', text: '気になる曲は見つかった？' },
        { pose: 'talk', text: 'ナビがじゃまなときは、右上の × でしまえるよ。' },
        { pose: 'point', text: '上のメニューから、見たいところへすぐ飛べるよ！' }
      ]
    };
    var POSES = ['talk', 'wave', 'point', 'smile'];
    var IMG = {};
    POSES.forEach(function (p) { IMG[p] = 'img/mimi/' + p + '.webp'; IMG[p + '_aa'] = 'img/mimi/' + p + '_aa.webp'; });
    IMG.blink = 'img/mimi/blink.webp';

    var el = $('#navi'), bubble = $('#naviBubble'), textEl = $('#naviText'), img = $('#naviImg');
    var wipe = $('#naviWipe'), hideBtn = $('#naviHide'), restore = $('#naviRestore');
    var ss = store('sessionStorage');
    var closed = false; try { closed = ss && ss.getItem('kordai-navi-off') === '1'; } catch (e) {}
    var inHero = true, curKey = null, idx = {}, idleI = 0;
    var typing = null, flap = null, hideT = null, restT = null, secT = null, pose = 'talk', hover = false, played = false;

    // load every frame early so swapping never flickers
    window.addEventListener('load', function () { Object.keys(IMG).forEach(function (k) { var im = new Image(); im.src = IMG[k]; }); });

    function frame(name) { if (img.getAttribute('src') !== IMG[name]) img.setAttribute('src', IMG[name]); }
    function stopTalk() { clearInterval(typing); clearInterval(flap); typing = flap = null; el.classList.remove('talking'); frame(pose); }
    function visible() { return !closed && !inHero; }
    function apply() {
      el.classList.toggle('off', !visible());
      restore.hidden = !closed;
    }

    // the whole line is placed (still invisible) before typing starts, so words never jump to the next line
    function layout(t) {
      textEl.classList.remove('all');
      textEl.textContent = '';
      var chars = [], parts = seg ? phrases(t, null).parts : [t];
      parts.forEach(function (part, i) {
        if (i) textEl.appendChild(document.createElement('wbr'));
        Array.from(part).forEach(function (ch) {
          var c = document.createElement('span'); c.className = 'c'; c.textContent = ch;
          textEl.appendChild(c); chars.push(c);
        });
      });
      return chars;
    }
    function say(line) {
      if (!visible()) return;
      clearTimeout(hideT); clearTimeout(restT); stopTalk();
      pose = line.pose || 'talk';
      bubble.classList.remove('hidden');
      el.classList.remove('done');
      var chars = layout(line.text);
      if (reduce) { finish(); return; }
      var n = 0;
      el.classList.add('talking');
      var open = false;
      flap = setInterval(function () { open = !open; frame(open ? pose + '_aa' : pose); }, 115);
      typing = setInterval(function () {
        if (n < chars.length) chars[n].className = 'c on';
        n++;
        if (n >= chars.length) finish();
      }, 42);
      function finish() {
        stopTalk(); textEl.classList.add('all');
        el.classList.add('done');
        restT = setTimeout(function () { pose = 'talk'; frame('talk'); }, 2600);
        scheduleHide();
      }
    }
    function scheduleHide() {
      clearTimeout(hideT);
      hideT = setTimeout(function () { if (hover) { scheduleHide(); return; } bubble.classList.add('hidden'); el.classList.remove('done'); }, 7500);
    }
    function sayKey(key) {
      var list = LINES[key]; if (!list) return;
      var k = idx[key] || 0;
      say(list[k % list.length]);
      idx[key] = k + 1;
    }

    // blink now and then (only in the plain pose, when quiet)
    (function blinkLoop() {
      setTimeout(function () {
        if (!typing && pose === 'talk' && visible()) { frame('blink'); setTimeout(function () { if (!typing && pose === 'talk') frame('talk'); }, 130); }
        blinkLoop();
      }, 2600 + Math.random() * 2600);
    })();

    wipe.addEventListener('click', function () {
      if (typing) { // finish the line at once
        stopTalk();
      }
      var key = curKey && LINES[curKey] && (idx[curKey] || 0) < LINES[curKey].length ? curKey : null;
      if (key) sayKey(key); else { say(LINES.idle[idleI % LINES.idle.length]); idleI++; }
    });
    el.addEventListener('mouseenter', function () { hover = true; });
    el.addEventListener('mouseleave', function () { hover = false; });
    hideBtn.addEventListener('click', function () {
      closed = true; try { ss && ss.setItem('kordai-navi-off', '1'); } catch (e) {}
      stopTalk(); apply(); restore.focus();
    });
    restore.addEventListener('click', function () {
      closed = false; try { ss && ss.removeItem('kordai-navi-off'); } catch (e) {}
      apply();
      if (visible()) say({ pose: 'wave', text: 'おかえり！また案内するね。' });
    });

    bubble.classList.add('hidden');
    apply();

    return {
      setHero: function (v) {
        if (v === inHero) return;
        inHero = v; apply();
        if (!v && curKey) { /* re-entering below the hero: keep quiet until the next section */ }
      },
      setSection: function (key) {
        if (key === curKey) return;
        curKey = key;
        // speak only once the reader has stopped on the section for a moment (not while flying past)
        clearTimeout(secT);
        if (key && !idx[key]) secT = setTimeout(function () { if (curKey === key && !idx[key]) sayKey(key); }, 650);
      },
      onPlay: function (title) {
        if (played) return; played = true;
        setTimeout(function () { say({ pose: 'smile', text: '「' + title + '」を再生中だよ♪ 止めたいときは下のプレイヤーでね。' }); }, 250);
      },
      say: say
    };
  })();

  /* =======================================================
     scroll: header state, active section, navi section, parallax
     ======================================================= */
  var hero = $('#hero');
  var naviTargets = $$('[data-navi]');
  var secs = ['music', 'video', 'about', 'price', 'contact'].map(function (id) { return document.getElementById(id); });
  var ghosts = $$('.sec-ghost');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var vh = window.innerHeight, y = window.scrollY;
    topbar.classList.toggle('scrolled', y > 20);

    var hb = hero.getBoundingClientRect().bottom;
    Navi.setHero(hb > vh * 0.45);

    // the block that crosses a line a little above the middle of the screen
    var line = vh * 0.45, key = null;
    naviTargets.forEach(function (t) { var r = t.getBoundingClientRect(); if (r.top <= line && r.bottom >= line) key = t.getAttribute('data-navi'); });
    Navi.setSection(key);

    var act = null;
    secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= vh * 0.4 && r.bottom >= vh * 0.4) act = s.id; });
    navLinks.forEach(function (a) { a.classList.toggle('active', a.dataset.sec === act); });

    if (!reduce) {
      ghosts.forEach(function (g) {
        var r = g.parentNode.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (vh - r.top) / (vh + r.height); // 0 → 1 while the section passes
        g.style.setProperty('--px', (60 - p * 260).toFixed(1) + 'px');
      });
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  jpWrap(document.body);
})();
