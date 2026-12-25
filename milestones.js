// Per-tab rolling 60-second milestones for the Trump satire character.
(() => {
  const lines = {
    10: 'Make America great again! And folks, look at that score. Tremendous. Absolutely tremendous.',
    20: "People keep asking about the Epstein files. That's a serious question, folks.",
    30: "Am I a bad leader? Well, this deal turned out to be a fucking disaster.",
    50: "I make deals, and sometimes they're complete shit. This one? A masterpiece of bad decisions.",
    100: "I take credit for good things I didn't do. What a terrific victory lap!"
  };
  const thresholds = Object.keys(lines).map(Number);
  let hits = [], fired = new Set(), queue = [], playing = null, captionTimer = null;
  const caption = document.querySelector('#dialogueCaption');
  const meter = document.querySelector('#minuteCount');
  function prune(now) {
    hits = hits.filter(t => now - t < 60000);
    for (const level of thresholds) if (hits.length < level) fired.delete(level);
    if (meter) meter.textContent = String(hits.length);
  }
  function playNext() {
    if (playing || !queue.length) return;
    const level = queue.shift();
    if (level === 100) {
      // The generated 100-hit recording was silent. Keep its caption available.
      playing = { pause() { clearTimeout(captionTimer); } };
      if (caption) {
        caption.textContent = 'FICTIONAL AI PARODY · ' + lines[level];
        caption.hidden = false;
      }
      captionTimer = setTimeout(() => {
        playing = null;
        if (caption) { caption.hidden = true; caption.textContent = ''; }
        playNext();
      }, 6000);
      return;
    }
    const clip = new Audio('./audio/milestone-' + level + '.wav');
    playing = clip;
    function finish() {
      if (playing !== clip) return;
      playing = null;
      if (caption) { caption.hidden = true; caption.textContent = ''; }
      playNext();
    }
    clip.onended = finish;
    clip.onerror = finish;
    if (caption) {
      caption.textContent = 'FICTIONAL AI PARODY · ' + lines[level];
      caption.hidden = false;
    }
    clip.play().catch(finish);
  }
  function stop() {
    queue = [];
    if (playing) { const clip = playing; playing = null; clip.pause(); }
    if (caption) { caption.hidden = true; caption.textContent = ''; }
  }
  globalThis.SlapMilestones = {
    hit(leader, enabled) {
      if (leader !== 'USA') return;
      const now = performance.now();
      prune(now);
      hits.push(now);
      prune(now);
      if (thresholds.includes(hits.length) && !fired.has(hits.length)) {
        fired.add(hits.length);
        if (enabled) { queue.push(hits.length); playNext(); }
      }
    },
    stop
  };
  setInterval(() => prune(performance.now()), 1000);
})();
