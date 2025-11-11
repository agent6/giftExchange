// --- State ---
const names = new Set(); // unique names
const restrictions = []; // { from, to }
let lastAssignments = null;

// --- Elements ---
const body = document.body;
const nameInput = document.getElementById('nameInput');
const addNameBtn = document.getElementById('addNameBtn');
const namesTags = document.getElementById('namesTags');
const nameCount = document.getElementById('nameCount');

const restrictionsCard = document.getElementById('restrictionsCard');
const fromSelect = document.getElementById('fromSelect');
const toSelect = document.getElementById('toSelect');
const addRestrictionBtn = document.getElementById('addRestrictionBtn');
const restrictionsTags = document.getElementById('restrictionsTags');
const clearRestrictionsBtn = document.getElementById('clearRestrictionsBtn');

const generateBtn = document.getElementById('generateBtn');
const copyBtn = document.getElementById('copyBtn');
const printBtn = document.getElementById('printBtn');
const resultsEl = document.getElementById('results');
const statusEl = document.getElementById('status');
const toggleAllBtn = document.getElementById('toggleAllBtn');

const themeToggle = document.getElementById('themeToggle');

// --- Theme ---
(function initTheme() {
  const stored = localStorage.getItem('giftx-theme');
  if (stored === 'dark') {
    body.classList.add('dark');
  }
})();

themeToggle.addEventListener('click', () => {
  body.classList.toggle('dark');
  localStorage.setItem('giftx-theme', body.classList.contains('dark') ? 'dark' : 'light');
});

// --- Helpers ---
function sanitizeName(name) {
  return name.trim();
}

function updateStatus(type, message) {
  statusEl.classList.remove('error', 'warn');
  if (type === 'error') {
    statusEl.classList.add('error');
  } else if (type === 'warn') {
    statusEl.classList.add('warn');
  }
  statusEl.querySelector('.status-text').innerHTML = message;
}

function escapeHtml(str) {
  return str.replace(/[&<>'"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[c] || c));
}

function renderNames() {
  namesTags.innerHTML = '';
  const arr = Array.from(names).sort((a, b) => a.localeCompare(b));
  nameCount.textContent = arr.length;

  arr.forEach(name => {
    const tag = document.createElement('div');
    tag.className = 'tag-pill';
    tag.innerHTML = `<span class="icon">👤</span><strong>${escapeHtml(name)}</strong>`;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'tag-remove';
    removeBtn.textContent = '✕';
    removeBtn.title = `Remove ${name}`;
    removeBtn.addEventListener('click', () => removeName(name));
    tag.appendChild(removeBtn);
    namesTags.appendChild(tag);
  });

  // Show/hide restrictions card
  if (arr.length >= 4) {
    restrictionsCard.style.display = 'flex';
  } else {
    restrictionsCard.style.display = 'none';
  }

  rebuildRestrictionSelects();
}

function removeName(name) {
  names.delete(name);
  // Remove any restriction involving this name
  for (let i = restrictions.length - 1; i >= 0; i--) {
    if (restrictions[i].from === name || restrictions[i].to === name) {
      restrictions.splice(i, 1);
    }
  }
  renderNames();
  renderRestrictions();
  lastAssignments = null;
  resultsEl.innerHTML = '<div class="label-soft">Assignments will appear here once you generate again.</div>';
  updateStatus('warn', 'Participant list changed. Generate a fresh set of assignments.');
  if (toggleAllBtn) toggleAllBtn.style.display = 'none';
}

function rebuildRestrictionSelects() {
  const arr = Array.from(names).sort((a, b) => a.localeCompare(b));
  const currentFrom = fromSelect.value || '';

  fromSelect.innerHTML = '';
  toSelect.innerHTML = '';

  if (arr.length < 4) {
    return;
  }

  // Giver placeholder
  const fromPlaceholder = document.createElement('option');
  fromPlaceholder.value = '';
  fromPlaceholder.textContent = 'Select giver';
  fromPlaceholder.disabled = true;
  fromSelect.appendChild(fromPlaceholder);

  // Populate givers
  arr.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    fromSelect.appendChild(opt);
  });

  // Restore giver selection if still valid
  if (currentFrom && arr.includes(currentFrom)) {
    fromSelect.value = currentFrom;
  } else {
    fromSelect.value = '';
    fromPlaceholder.selected = true;
  }

  updateToOptionsForFrom();
}

function updateToOptionsForFrom() {
  const arr = Array.from(names).sort((a, b) => a.localeCompare(b));
  const selectedFrom = fromSelect.value;

  toSelect.innerHTML = '';

  if (arr.length < 4) {
    return;
  }

  // Receiver placeholder
  const toPlaceholder = document.createElement('option');
  toPlaceholder.value = '';
  toPlaceholder.textContent = 'Select receiver';
  toPlaceholder.disabled = true;
  toPlaceholder.selected = true;
  toSelect.appendChild(toPlaceholder);

  // Populate receivers, excluding selected giver
  arr.forEach(name => {
    if (!selectedFrom || name !== selectedFrom) {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      toSelect.appendChild(opt);
    }
  });
}

fromSelect.addEventListener('change', updateToOptionsForFrom);

function renderRestrictions() {
  restrictionsTags.innerHTML = '';
  restrictions.forEach((r, index) => {
    const tag = document.createElement('div');
    tag.className = 'tag-pill';
    tag.innerHTML = `<span class="icon">🚫</span><strong>${escapeHtml(r.from)}</strong><span style="font-size:0.7rem;color:var(--muted);">cannot get</span><strong>${escapeHtml(r.to)}</strong>`;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'tag-remove';
    removeBtn.textContent = '✕';
    removeBtn.title = `Remove restriction ${r.from} ↛ ${r.to}`;
    removeBtn.addEventListener('click', () => {
      restrictions.splice(index, 1);
      renderRestrictions();
      lastAssignments = null;
    });
    tag.appendChild(removeBtn);
    restrictionsTags.appendChild(tag);
  });
}

// --- Name actions ---
function addName() {
  let name = sanitizeName(nameInput.value);
  if (!name) {
    updateStatus('warn', 'Enter a name before adding.');
    return;
  }
  if (names.has(name)) {
    updateStatus('warn', `"${escapeHtml(name)}" is already in the list.`);
    nameInput.value = '';
    return;
  }
  if (name.length > 40) {
    updateStatus('warn', 'Keep names reasonably short (40 characters max).');
    return;
  }
  names.add(name);
  nameInput.value = '';
  renderNames();
  updateStatus('warn', 'Participants updated. Generate to see new assignments.');
}

addNameBtn.addEventListener('click', addName);
nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addName();
  }
});

// --- Restriction actions ---
addRestrictionBtn.addEventListener('click', () => {
  const from = fromSelect.value;
  const to = toSelect.value;

  if (!from || !to) {
    updateStatus('warn', 'Choose both giver and receiver to create a restriction.');
    return;
  }
  if (from === to) {
    updateStatus('warn', 'Self matches are already disallowed. Pick a different receiver.');
    return;
  }

  if (!names.has(from) || !names.has(to)) {
    updateStatus('error', 'Both names must be valid participants.');
    return;
  }

  if (restrictions.some(r => r.from === from && r.to === to)) {
    updateStatus('warn', 'That restriction already exists.');
    return;
  }

  restrictions.push({ from, to });
  renderRestrictions();
  updateStatus('warn', `Blocked ${escapeHtml(from)} from getting ${escapeHtml(to)}.`);
  lastAssignments = null;
  rebuildRestrictionSelects();
});

clearRestrictionsBtn.addEventListener('click', () => {
  if (!restrictions.length) return;
  restrictions.length = 0;
  renderRestrictions();
  lastAssignments = null;
  updateStatus('warn', 'All restrictions cleared.');
});

// --- Matching logic ---
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildPossibleReceivers() {
  const arr = Array.from(names);
  const blocked = new Map();
  restrictions.forEach(r => {
    if (!blocked.has(r.from)) blocked.set(r.from, new Set());
    blocked.get(r.from).add(r.to);
  });

  const map = {};
  arr.forEach(from => {
    const cannot = blocked.get(from) || new Set();
    const candidates = arr.filter(to => to !== from && !cannot.has(to));
    map[from] = candidates;
  });

  return map;
}

function isFeasible(possible) {
  // Quick feasibility check: each giver must have at least one option
  return Object.values(possible).every(list => list.length > 0);
}

function findMatching() {
  const givers = Array.from(names);
  const possible = buildPossibleReceivers();

  if (!isFeasible(possible)) {
    return null;
  }

  // Sort givers by fewest options first (heuristic for faster backtracking)
  givers.sort((a, b) => possible[a].length - possible[b].length);

  const used = new Set();
  const assignment = {};

  function backtrack(i) {
    if (i === givers.length) return true;
    const giver = givers[i];

    const options = shuffle([...possible[giver]]).filter(o => !used.has(o));
    if (options.length === 0) return false;

    for (const receiver of options) {
      assignment[giver] = receiver;
      used.add(receiver);
      if (backtrack(i + 1)) return true;
      used.delete(receiver);
      delete assignment[giver];
    }
    return false;
  }

  const ok = backtrack(0);
  return ok ? assignment : null;
}

// --- Print slips ---
function buildPrintSlips() {
  const container = document.getElementById('printSlipsContainer');
  container.innerHTML = '';
  if (!lastAssignments) return;

  const ordered = Object.keys(lastAssignments).sort((a, b) => a.localeCompare(b));
  ordered.forEach(giver => {
    const receiver = lastAssignments[giver];
    const slip = document.createElement('div');
    slip.className = 'print-slip';
    slip.innerHTML = `
      <div class="slip-label">Secret Gift Assignment</div>
      <div class="slip-line">
        <span class="slip-caption">For:</span> <span class="slip-name">${escapeHtml(giver)}</span>
        &nbsp;—&nbsp;
        <span class="slip-caption">You give to:</span> <span class="slip-target">${escapeHtml(receiver)}</span>
      </div>
    `;
    container.appendChild(slip);
  });
}

printBtn.addEventListener('click', () => {
  if (!lastAssignments) {
    updateStatus('warn', 'Generate assignments before printing slips.');
    return;
  }
  buildPrintSlips();
  window.print();
});

// --- Generate & display ---
generateBtn.addEventListener('click', () => {
  const count = names.size;
  if (count < 3) {
    updateStatus('error', 'You need at least 3 participants for a valid exchange.');
    resultsEl.innerHTML = '<div class="label-soft">Add more people to generate assignments.</div>';
    return;
  }

  const assignment = findMatching();
  if (!assignment) {
    updateStatus('error', 'No valid assignments found. Try removing or relaxing some restrictions.');
    resultsEl.innerHTML = '<div class="label-soft">Your current rules block all solutions. Adjust & try again.</div>';
    lastAssignments = null;
    if (toggleAllBtn) toggleAllBtn.style.display = 'none';
    return;
  }

  lastAssignments = assignment;

  resultsEl.innerHTML = '';
  const ordered = Object.keys(assignment).sort((a,b)=>a.localeCompare(b));

  ordered.forEach(giver => {
    const receiver = assignment[giver];
    const row = document.createElement('div');
    row.className = 'result-row';
    row.innerHTML = `
      <span class="name">${escapeHtml(giver)}</span>
      <span class="arrow">gives to</span>
      <span class="name">${escapeHtml(receiver)}</span>
    `;

    // Mask the receiver name initially (right side)
    const nameSpans = row.querySelectorAll('span.name');
    const receiverSpan = nameSpans[1];
    receiverSpan.classList.add('receiver', 'masked');

    // Add per-row reveal/hide control at far right
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-ghost-sm reveal-btn';
    btn.textContent = 'Reveal';
    btn.addEventListener('click', () => {
      const isMasked = receiverSpan.classList.contains('masked');
      if (isMasked) {
        receiverSpan.classList.remove('masked');
        btn.textContent = 'Hide';
      } else {
        receiverSpan.classList.add('masked');
        btn.textContent = 'Reveal';
      }
      // Update the global toggle label based on aggregate state
      const anyMasked = resultsEl.querySelector('.name.receiver.masked, .name.masked');
      const labelEl = toggleAllBtn?.querySelector('.toggle-all-label');
      if (labelEl) labelEl.textContent = anyMasked ? 'Show all' : 'Hide all';
    });
    row.appendChild(btn);

    resultsEl.appendChild(row);
  });

  // Show the global reveal/hide control (defaults to Show all)
  if (toggleAllBtn) {
    toggleAllBtn.style.display = 'inline-flex';
    const labelEl = toggleAllBtn.querySelector('.toggle-all-label');
    if (labelEl) labelEl.textContent = 'Show all';
  }

  updateStatus('none', `Generated a valid set for ${count} participants. All restrictions respected.`);
});

copyBtn.addEventListener('click', () => {
  if (!lastAssignments) {
    updateStatus('warn', 'Generate assignments before copying.');
    return;
  }
  const lines = Object.keys(lastAssignments)
    .sort((a,b)=>a.localeCompare(b))
    .map(giver => `${giver} → ${lastAssignments[giver]}`);
  const text = 'Gift Exchange Assignments\n' + lines.join('\n');
  navigator.clipboard.writeText(text).then(() => {
    updateStatus('none', 'Assignments copied to clipboard. Paste into your messages or emails.');
  }).catch(() => {
    updateStatus('warn', 'Clipboard blocked. You can manually select & copy the list instead.');
  });
});

// Global show/hide all control
toggleAllBtn?.addEventListener('click', () => {
  if (!resultsEl) return;
  const receiverSpans = resultsEl.querySelectorAll('.result-row .name.receiver');
  if (!receiverSpans.length) return;

  // If any are masked, reveal all; otherwise mask all
  const anyMasked = Array.from(receiverSpans).some(s => s.classList.contains('masked'));
  const reveal = anyMasked;

  receiverSpans.forEach(s => {
    if (reveal) {
      s.classList.remove('masked');
    } else {
      s.classList.add('masked');
    }
  });

  // Sync per-row button labels
  const rowButtons = resultsEl.querySelectorAll('.result-row .reveal-btn');
  rowButtons.forEach(btn => {
    btn.textContent = reveal ? 'Hide' : 'Reveal';
  });

  // Update global toggle label
  const labelEl = toggleAllBtn.querySelector('.toggle-all-label');
  if (labelEl) labelEl.textContent = reveal ? 'Hide all' : 'Show all';
});
