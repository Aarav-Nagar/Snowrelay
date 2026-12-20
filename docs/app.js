'use strict';
(function () {
  const R = window.Relay;
  const STORAGE_KEY = 'snowrelay.board.v1';
  const el = id => document.getElementById(id);

  let people = loadInitial();
  let activeFilter = 'all';
  let searchQuery = '';
  let ownerFilter = '';

  function loadInitial() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return R.load(saved);
    } catch {
      // Ignore damaged local storage and fall back to sample data.
    }
    const initial = R.sample(Date.now());
    persist(initial);
    return initial;
  }

  function persist(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, people: next }));
    } catch {
      // Ignore storage quota errors in restricted/private browsers.
    }
  }

  function nextId() {
    return people.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  }

  function announce(msg) {
    el('statusLive').textContent = msg;
  }

  function renderOwners() {
    const select = el('ownerFilter');
    const prev = ownerFilter;
    const owners = [...new Set(people.map(p => p.owner).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    select.innerHTML = '<option value="">All coordinators</option>';
    for (const o of owners) {
      const opt = document.createElement('option');
      opt.value = o;
      opt.textContent = o;
      select.append(opt);
    }
    if (owners.includes(prev)) select.value = prev;
    else {
      ownerFilter = '';
      select.value = '';
    }
  }

  function makeButton(label, cls, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function makeBadge(text, cls) {
    const span = document.createElement('span');
    span.className = 'badge ' + cls;
    span.textContent = text;
    return span;
  }

  function render() {
    const now = Date.now();
    el('clockNote').textContent = 'Board clock: ' + R.stamp(now);

    const sorted = R.ordered(people, now);
    const urgentCount = sorted.filter(p => p.urgent).length;
    const waitingCount = sorted.filter(p => p.waiting).length;
    const okCount = sorted.filter(p => !p.waiting).length;

    el('countUrgent').textContent = String(urgentCount);
    el('countWaiting').textContent = String(waitingCount);
    el('countOk').textContent = String(okCount);
    el('countTotal').textContent = String(sorted.length);

    renderOwners();

    const q = searchQuery.trim().toLowerCase();
    const visible = sorted.filter(p => {
      if (activeFilter === 'waiting' && !p.waiting) return false;
      if (activeFilter === 'urgent' && !p.urgent) return false;
      if (activeFilter === 'heatOff' && p.heat !== 'Off') return false;
      if (ownerFilter && p.owner !== ownerFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.owner.toLowerCase().includes(q)) return false;
      return true;
    });

    const list = el('boardList');
    list.innerHTML = '';
    el('emptyState').hidden = visible.length > 0;

    for (const p of visible) {
      const li = document.createElement('li');
      const cardCls = p.urgent ? 'urgent' : p.waiting ? 'waiting' : 'ok';
      li.className = 'person-card ' + cardCls;
      li.dataset.personId = String(p.id);

      const top = document.createElement('div');
      top.className = 'card-top';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'card-title';
      const nameEl = document.createElement('span');
      nameEl.className = 'card-name';
      nameEl.textContent = p.name;
      titleWrap.append(nameEl);
      titleWrap.append(makeBadge(p.reason, cardCls));

      const heatCls = p.heat === 'Off' ? 'heat-off' : p.heat === 'On' ? 'heat-on' : 'heat-unknown';
      titleWrap.append(makeBadge('Heat: ' + p.heat, heatCls));
      top.append(titleWrap);

      const timing = document.createElement('strong');
      timing.textContent = R.relative(p, now);
      top.append(timing);
      li.append(top);

      const meta = document.createElement('div');
      meta.className = 'card-meta';
      const items = [
        'Coordinator: ' + (p.owner || 'Unassigned'),
        'Cadence: every ' + (p.every >= 60 ? (p.every / 60) + ' hr' : p.every + ' min'),
        'Logged: ' + R.stamp(p.at)
      ];
      for (const text of items) {
        const span = document.createElement('span');
        span.textContent = text;
        meta.append(span);
      }
      li.append(meta);

      if (p.note) {
        const note = document.createElement('p');
        note.className = 'card-note';
        note.textContent = 'Note: ' + p.note;
        li.append(note);
      }

      const actions = document.createElement('div');
      actions.className = 'card-actions';
      actions.append(makeButton('Mark checked in', 'small secondary', () => quickUpdate(p.id, { status: 'ok', at: Date.now() }, p.name + ' marked checked in.')));
      actions.append(makeButton(p.heat === 'Off' ? 'Mark heat on' : 'Mark heat off', 'small secondary', () => quickUpdate(p.id, { heat: p.heat === 'Off' ? 'On' : 'Off', at: Date.now() }, p.name + ' heat updated.')));
      actions.append(makeButton('Request help', 'small secondary', () => quickUpdate(p.id, { status: 'help', at: Date.now() }, p.name + ' marked help requested.')));
      actions.append(makeButton('No reply', 'small secondary', () => quickUpdate(p.id, { status: 'unknown', at: Date.now() }, p.name + ' marked awaiting reply.')));
      actions.append(makeButton('Edit', 'small ghost', () => startEdit(p.id)));
      actions.append(makeButton('Remove', 'small ghost', () => removePerson(p.id)));
      li.append(actions);

      list.append(li);
    }

    el('handoffText').value = R.handoff(people, now, el('includeNotesChk').checked);
  }

  function quickUpdate(id, patch, msg) {
    people = people.map(p => (p.id === id ? R.validate({ ...p, ...patch }) : p));
    persist(people);
    render();
    announce(msg);
  }

  function removePerson(id) {
    const target = people.find(p => p.id === id);
    people = people.filter(p => p.id !== id);
    if (Number(el('editId').value) === id) resetForm();
    persist(people);
    render();
    if (target) announce('Removed ' + target.name + '.');
  }

  function startEdit(id) {
    const p = people.find(item => item.id === id);
    if (!p) return;
    el('editId').value = String(p.id);
    el('nameInput').value = p.name;
    el('ownerInput').value = p.owner;
    el('everySelect').value = String(p.every);
    el('statusSelect').value = p.status;
    el('heatSelect').value = p.heat;
    el('noteInput').value = p.note;
    el('formTitle').textContent = 'Edit Household';
    el('saveBtn').textContent = 'Save changes';
    el('cancelEditBtn').hidden = false;
    el('formError').hidden = true;
    el('nameInput').focus();
  }

  function resetForm() {
    el('personForm').reset();
    el('editId').value = '';
    el('everySelect').value = '30';
    el('statusSelect').value = 'unknown';
    el('heatSelect').value = 'Unknown';
    el('formTitle').textContent = 'Add Household';
    el('saveBtn').textContent = 'Add to board';
    el('cancelEditBtn').hidden = true;
    el('formError').hidden = true;
  }

  el('personForm').addEventListener('submit', e => {
    e.preventDefault();
    const errEl = el('formError');
    errEl.hidden = true;
    const editId = Number(el('editId').value);
    const existing = editId ? people.find(p => p.id === editId) : null;
    try {
      const candidate = R.validate({
        id: existing ? existing.id : nextId(),
        name: el('nameInput').value,
        owner: el('ownerInput').value,
        status: el('statusSelect').value,
        heat: el('heatSelect').value,
        every: Number(el('everySelect').value),
        at: Date.now(),
        note: el('noteInput').value
      });
      if (!existing && people.length >= 60) {
        throw Error('Board limit is 60 households.');
      }
      if (existing) {
        people = people.map(p => (p.id === existing.id ? candidate : p));
        announce('Updated ' + candidate.name + '.');
      } else {
        people = [...people, candidate];
        announce('Added ' + candidate.name + '.');
      }
      persist(people);
      resetForm();
      render();
    } catch (err) {
      errEl.textContent = err.message || 'Check the household label and fields.';
      errEl.hidden = false;
    }
  });

  el('cancelEditBtn').addEventListener('click', resetForm);

  for (const chip of document.querySelectorAll('.chip')) {
    chip.addEventListener('click', () => {
      activeFilter = chip.dataset.filter;
      for (const c of document.querySelectorAll('.chip')) {
        c.setAttribute('aria-pressed', String(c === chip));
      }
      render();
    });
  }

  el('searchInput').addEventListener('input', e => {
    searchQuery = e.target.value;
    render();
  });

  el('ownerFilter').addEventListener('change', e => {
    ownerFilter = e.target.value;
    render();
  });

  el('includeNotesChk').addEventListener('change', render);

  el('loadSampleBtn').addEventListener('click', () => {
    people = R.sample(Date.now());
    persist(people);
    resetForm();
    render();
    el('ioMessage').textContent = 'Loaded 4 sample households.';
  });

  el('clearBoardBtn').addEventListener('click', () => {
    people = [];
    persist(people);
    resetForm();
    render();
    el('ioMessage').textContent = 'Board cleared.';
  });

  el('copyHandoffBtn').addEventListener('click', async () => {
    const text = el('handoffText').value;
    try {
      await navigator.clipboard.writeText(text);
      el('ioMessage').textContent = 'Handoff copied to clipboard.';
    } catch {
      el('handoffText').select();
      el('ioMessage').textContent = 'Selected handoff text for manual copy.';
    }
  });

  el('printBtn').addEventListener('click', () => window.print());

  el('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ version: 1, people }, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'snowrelay-board.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    el('ioMessage').textContent = 'Exported snowrelay-board.json.';
  });

  el('importFile').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      people = R.load(text);
      persist(people);
      resetForm();
      render();
      el('ioMessage').textContent = 'Imported ' + people.length + ' household records.';
    } catch (err) {
      el('ioMessage').textContent = 'Import rejected: ' + (err.message || 'Invalid JSON file.');
    } finally {
      e.target.value = '';
    }
  });

  render();
  setInterval(render, 15000);
})();
