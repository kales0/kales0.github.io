// PASTE INTO THE PAGE THAT HOLDS THE GAME (https://claude.ai/artifact/QcjzPapU2pPAsYKfMA9B8P, in the desktop app's built-in
// browser on the owner's PC): helpers that talk to the game's frame (src/game/Remote.js) and lay many stills out as one sheet.
//   await __go('track=deeps&q=high&autostart=race&auto=1&nodr')   restart on a circuit; resolves with its `stat` when ready
//   await __sheet([0, 60, 120, …], '' | 'drone' | 'high')          the car at each s; a sheet of small stills over the page
//   __hide()                                                       take the sheet away
//   await __sr({ cmd: 'stat' | 'at' | 'cam' | 'drone' | 'hud' | 'time' | 'shot', … })   one message to the game
window.__sr = (msg, ms = 8000) =>
  new Promise((res) => {
    const f = document.querySelector('iframe');
    if (!f) return res({ noframe: true });
    const id = Math.random();
    const h = (e) => {
      if (e.data && e.data.sr === 2 && e.data.id === id) {
        removeEventListener('message', h);
        res(e.data.out);
      }
    };
    addEventListener('message', h);
    const send = (w, d) => {
      try {
        w.postMessage({ sr: 1, id, ...msg }, '*');
        if (d < 3) for (let i = 0; i < w.length; i++) send(w[i], d + 1);
      } catch (e) {}
    };
    send(f.contentWindow, 0);
    setTimeout(() => {
      removeEventListener('message', h);
      res({ timeout: true });
    }, ms);
  });
// (the game is drawn 1280 x 720 whatever the pane's size, and shown scaled to fit: the sheets are laid over it at the pane's own pixels)
window.__fit = () => {
  const f = document.querySelector('iframe');
  if (!f) return false;
  const k = Math.min(innerWidth / 1280, 1);
  f.style.cssText += ';position:fixed;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;transform:scale(' + k + ');z-index:2147483000';
  return true;
};
window.__go = async (hash) => {
  window.__fit();
  await window.__sr({ cmd: 'go', hash });
  await new Promise((r) => setTimeout(r, 2500));
  let st;
  for (let i = 0; i < 60; i++) {
    st = await window.__sr({ cmd: 'stat' }, 3000);
    if (st && st.ready) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  await new Promise((r) => setTimeout(r, 1500));
  await window.__sr({ cmd: 'hud', off: true });
  return st;
};
window.__sheet = async (list, mode, cols = 2, tw = 400, th = 200, ay = 0.18) => {
  let cv = document.getElementById('sr-sheet');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'sr-sheet';
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;background:#000';
    document.body.appendChild(cv);
  }
  const rows = Math.ceil(list.length / cols);
  cv.width = cols * tw;
  cv.height = rows * th;
  cv.style.display = 'block';
  const cx = cv.getContext('2d');
  cx.fillStyle = '#000';
  cx.fillRect(0, 0, cv.width, cv.height);
  let n = 0;
  for (const s of list) {
    if (mode === 'drone' || mode === 'high') await window.__sr({ cmd: 'drone', s, high: mode === 'high' });
    else {
      await window.__sr({ cmd: 'cam', cam: null });
      await window.__sr({ cmd: 'at', s });
    }
    await new Promise((r) => setTimeout(r, mode ? 900 : 650));
    const o = await window.__sr({ cmd: 'shot', w: tw, h: th, ay: mode ? 0.5 : ay }, 6000);
    const x = (n % cols) * tw,
      y = Math.floor(n / cols) * th;
    if (o && o.jpg) {
      const im = new Image();
      im.src = o.jpg;
      await im.decode();
      cx.drawImage(im, x, y);
    }
    cx.font = 'bold 13px monospace';
    cx.fillStyle = '#000';
    cx.fillRect(x, y, 54, 16);
    cx.fillStyle = '#fff';
    cx.fillText(String(s), x + 3, y + 12);
    n++;
  }
  return n;
};
window.__hide = () => {
  const cv = document.getElementById('sr-sheet');
  if (cv) cv.style.display = 'none';
};
'gpu-review helpers ready';
