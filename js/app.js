/**
 * Lógica de interfaz de la To-Do List App.
 * Enrutamiento por hash (#/, #/agregar, #/lista, #/tarea/:id)
 * para tener 4 pantallas en una sola página (SPA).
 */
(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const TYPE_INFO = {
    trabajo:  { label: 'Trabajo',  icon: '💼' },
    casa:     { label: 'Casa',     icon: '🏠' },
    negocios: { label: 'Negocios', icon: '📈' }
  };

  const VIEW_TITLES = { home: 'Inicio', add: 'Agregar tarea', list: 'Lista de tareas', detail: 'Detalle de tarea', notfound: 'Tarea' };

  const listState = { estado: 'pendientes', tipo: '', q: '' };

  // ---------- Utilidades ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('es-GT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function confirmDelete(task) {
    const dlg = $('#confirmDialog');
    $('#confirmText').textContent = `Se eliminará "${task.title}". Esta acción no se puede deshacer.`;
    return new Promise(resolve => {
      if (typeof dlg.showModal !== 'function') return resolve(window.confirm($('#confirmText').textContent));
      dlg.returnValue = '';
      dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
      dlg.showModal();
    });
  }

  async function deleteTask(id, after) {
    const task = TaskStore.get(id);
    if (!task) return;
    if (await confirmDelete(task)) {
      TaskStore.remove(id);
      toast('Tarea eliminada');
      after();
    }
  }

  function toggleTask(id, completed) {
    TaskStore.setCompleted(id, completed);
    toast(completed ? '✔ Tarea completada' : 'Tarea marcada como pendiente');
  }

  // ---------- Elemento de lista reutilizable ----------
  function taskItem(t, { compact = false } = {}) {
    const ti = TYPE_INFO[t.type];
    return `
      <li class="task ${t.completed ? 'is-done' : ''}" data-id="${t.id}">
        <label class="check" title="${t.completed ? 'Marcar como pendiente' : 'Marcar como completada'}">
          <input type="checkbox" data-action="toggle" ${t.completed ? 'checked' : ''} aria-label="Completar ${esc(t.title)}">
          <span></span>
        </label>
        <a class="task-body" href="#/tarea/${t.id}">
          <span class="task-title">${esc(t.title)}</span>
          ${compact ? '' : `<span class="task-desc">${esc(t.description)}</span>`}
          <span class="badge badge-${t.type}">${ti.icon} ${ti.label}</span>
        </a>
        ${compact ? '' : `<button class="icon-btn" data-action="delete" aria-label="Eliminar ${esc(t.title)}" title="Eliminar">🗑</button>`}
      </li>`;
  }

  // ---------- Pantalla: Inicio ----------
  function renderHome() {
    const s = TaskStore.stats();
    $('#countPending').textContent = s.pending;
    $('#countDone').textContent = s.done;
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    $('#progressPct').textContent = pct + '%';
    $('#progressFill').style.width = pct + '%';
    $('#progressBar').setAttribute('aria-valuenow', pct);

    const h = new Date().getHours();
    $('#greeting').textContent = (h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches') +
      (s.pending ? ` — tienes ${s.pending} tarea${s.pending === 1 ? '' : 's'} pendiente${s.pending === 1 ? '' : 's'}.` : ' — ¡no tienes pendientes!');

    $('#typeGrid').innerHTML = TaskStore.TYPES.map(ty => `
      <a class="type-card type-${ty}" href="#/lista?estado=pendientes&tipo=${ty}">
        <span class="type-icon">${TYPE_INFO[ty].icon}</span>
        <span class="type-count">${s.byType[ty]}</span>
        <span class="type-name">${TYPE_INFO[ty].label}</span>
      </a>`).join('');

    const recent = TaskStore.all().filter(t => !t.completed).slice(0, 3);
    $('#recentList').innerHTML = recent.length
      ? recent.map(t => taskItem(t, { compact: true })).join('')
      : '<li class="muted">No hay tareas pendientes. 🎉</li>';
  }

  // ---------- Pantalla: Lista ----------
  function renderList() {
    $$('#statusTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.estado === listState.estado));
    $('#typeFilter').value = listState.tipo;
    $('#searchBox').value = listState.q;

    const q = listState.q.toLowerCase();
    const tasks = TaskStore.all().filter(t =>
      (listState.estado === 'todas' || (listState.estado === 'completadas') === t.completed) &&
      (!listState.tipo || t.type === listState.tipo) &&
      (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
    );
    // Pendientes primero cuando se ven todas
    tasks.sort((a, b) => a.completed - b.completed);

    $('#taskList').innerHTML = tasks.map(t => taskItem(t)).join('');
    $('#emptyState').hidden = tasks.length > 0;
  }

  // ---------- Pantalla: Detalle ----------
  function renderDetail(id) {
    const t = TaskStore.get(id);
    if (!t) return false;
    const ti = TYPE_INFO[t.type];
    $('#detailCard').innerHTML = `
      <span class="badge badge-${t.type}">${ti.icon} ${ti.label}</span>
      <h2 class="detail-title">${esc(t.title)}</h2>
      <span class="status ${t.completed ? 'status-done' : 'status-pending'}" data-testid="detail-status">
        ${t.completed ? '✔ Completada' : '⏳ Pendiente'}
      </span>
      <h3>Descripción</h3>
      <p class="detail-desc">${esc(t.description)}</p>
      <dl class="meta">
        <dt>Tipo</dt><dd>${ti.label}</dd>
        <dt>Creada</dt><dd>${fmtDate(t.createdAt)}</dd>
        <dt>Completada</dt><dd>${fmtDate(t.completedAt)}</dd>
      </dl>
      <div class="form-actions">
        <button class="btn btn-danger-ghost" data-action="delete">🗑 Eliminar</button>
        <button class="btn btn-primary" data-action="toggle">
          ${t.completed ? '↺ Marcar pendiente' : '✔ Marcar completada'}
        </button>
      </div>`;
    $('#detailCard').dataset.id = t.id;
    return true;
  }

  // ---------- Enrutador ----------
  function show(view) {
    $$('.view').forEach(v => { v.hidden = v.dataset.view !== view; });
    $$('.bottom-nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === view || (view === 'detail' && a.dataset.nav === 'list')));
    $('#viewTitle').textContent = VIEW_TITLES[view];
    $('#backBtn').hidden = view === 'home';
    document.title = VIEW_TITLES[view] + ' · To-Do List App';
    window.scrollTo(0, 0);
  }

  function router() {
    const hash = location.hash.replace(/^#/, '') || '/';
    const [path, query] = hash.split('?');
    const params = new URLSearchParams(query || '');

    if (path === '/' || path === '') { renderHome(); show('home'); }
    else if (path === '/agregar') { resetForm(); show('add'); $('#fTitle').focus(); }
    else if (path === '/lista') {
      if (params.has('estado')) listState.estado = params.get('estado');
      listState.tipo = params.get('tipo') || (params.has('estado') ? '' : listState.tipo);
      renderList(); show('list');
    }
    else if (path.startsWith('/tarea/')) {
      show(renderDetail(decodeURIComponent(path.slice(7))) ? 'detail' : 'notfound');
    }
    else { location.hash = '#/'; }
  }

  // ---------- Formulario ----------
  function resetForm() {
    $('#taskForm').reset();
    $('#descCount').textContent = '0';
    ['errTitle', 'errDesc', 'errType'].forEach(id => { $('#' + id).textContent = ''; });
    $$('#taskForm .invalid').forEach(el => el.classList.remove('invalid'));
  }

  $('#fDesc').addEventListener('input', e => { $('#descCount').textContent = e.target.value.length; });

  // Borra el mensaje de error de un campo en cuanto el usuario lo corrige
  $('#taskForm').addEventListener('input', e => {
    const errId = { title: 'errTitle', description: 'errDesc', type: 'errType' }[e.target.name];
    if (!errId) return;
    $('#' + errId).textContent = '';
    e.target.classList.remove('invalid');
  });

  $('#taskForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    const data = { title: f.title.value.trim(), description: f.description.value.trim(), type: f.type.value };
    let ok = true;
    const check = (cond, errId, field, msg) => {
      $('#' + errId).textContent = cond ? '' : msg;
      if (field) field.classList.toggle('invalid', !cond);
      if (!cond) ok = false;
    };
    check(data.title.length > 0, 'errTitle', f.title, 'Escribe el nombre de la tarea.');
    check(data.description.length > 0, 'errDesc', f.description, 'Escribe una descripción.');
    check(!!data.type, 'errType', null, 'Selecciona el tipo de tarea.');
    if (!ok) return;

    TaskStore.add(data);
    toast('✔ Tarea agregada');
    listState.estado = 'pendientes';
    listState.tipo = '';
    listState.q = '';
    location.hash = '#/lista';
  });

  // ---------- Eventos de lista ----------
  function listClick(rerender) {
    return e => {
      const li = e.target.closest('.task');
      if (!li) return;
      const action = e.target.dataset.action;
      if (action === 'toggle') { toggleTask(li.dataset.id, e.target.checked); setTimeout(rerender, 250); }
      if (action === 'delete') { e.preventDefault(); deleteTask(li.dataset.id, rerender); }
    };
  }
  $('#taskList').addEventListener('change', listClick(renderList));
  $('#taskList').addEventListener('click', e => { if (e.target.dataset.action === 'delete') listClick(renderList)(e); });
  $('#recentList').addEventListener('change', listClick(renderHome));

  $('#statusTabs').addEventListener('click', e => {
    if (!e.target.dataset.estado) return;
    listState.estado = e.target.dataset.estado;
    renderList();
  });
  $('#typeFilter').addEventListener('change', e => { listState.tipo = e.target.value; renderList(); });
  $('#searchBox').addEventListener('input', e => { listState.q = e.target.value; renderList(); });

  $('#detailCard').addEventListener('click', e => {
    const id = $('#detailCard').dataset.id;
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'toggle') { const t = TaskStore.get(id); toggleTask(id, !t.completed); renderDetail(id); }
    if (action === 'delete') deleteTask(id, () => { location.hash = '#/lista'; });
  });

  $('#backBtn').addEventListener('click', () => {
    // Detalle regresa a la lista; las demás pantallas regresan al inicio
    location.hash = location.hash.startsWith('#/tarea/') ? '#/lista' : '#/';
  });

  // ---------- Inicio ----------
  TaskStore.seedIfFirstRun();
  window.addEventListener('hashchange', router);
  router();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
