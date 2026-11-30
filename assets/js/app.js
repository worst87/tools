/* ============================================================================
 * app.js  —  Hash router + page rendering (home, tool, workflow, coding, about).
 * Routes:  #/  ·  #/tool/<id>  ·  #/workflow  ·  #/coding  ·  #/about
 * Tool pages auto-generate their form AND render the tool's documentation.
 * ==========================================================================*/
(function (MBT) {
  'use strict';
  var ui = MBT.ui, el = ui.el;
  var app = document.getElementById('app');
  var SITE = 'Worst Toolkit';

  function initTheme() {
    var saved = null; try { saved = localStorage.getItem('mbt-theme'); } catch (e) {}
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    var btn = document.getElementById('themeToggle');
    btn.addEventListener('click', function () { var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', cur); try { localStorage.setItem('mbt-theme', cur); } catch (e) {} });
  }
  function setActiveNav(route) { document.querySelectorAll('.nav-links a').forEach(function (a) { var active = a.getAttribute('data-route') === route; a.classList.toggle('active', active); if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

  /* ---- home -------------------------------------------------------------- */
  function renderHome() {
    setActiveNav('home');
    var grids = {}, sections = [];
    var search = el('input', { class: 'search-input', type: 'search', placeholder: 'Search tools by name or function', 'aria-label': 'Search the tool directory' });
    MBT.categories.forEach(function (cat) {
      var tools = MBT.toolsByCategory(cat); if (!tools.length) return;
      var grid = el('div', { class: 'card-grid' }, tools.map(toolCard));
      grids[cat] = { grid: grid, title: el('h2', { class: 'cat-title' }, cat) };
      sections.push(grids[cat].title, grid);
    });
    function applyFilter() {
      var q = search.value.trim().toLowerCase();
      MBT.categories.forEach(function (cat) { var g = grids[cat]; if (!g) return; var any = false; Array.prototype.forEach.call(g.grid.children, function (card) { var hit = !q || card.dataset.search.indexOf(q) !== -1; card.style.display = hit ? '' : 'none'; if (hit) any = true; }); g.title.style.display = any ? '' : 'none'; g.grid.style.display = any ? '' : 'none'; });
    }
    var empty = el('p', {class: 'directory-empty', hidden: true, role: 'status'}, 'No matching tools. Try a tool name or category.');
    search.addEventListener('input', function () { applyFilter(); empty.hidden = Object.values(grids).some(function (g) { return g.grid.style.display !== 'none'; }); });
    var header = el('div', { class: 'directory-header' }, [el('h1', null, 'Molecular biology tools'), search]);
    var wrap = el('div', { class: 'container view directory' }, [header, empty].concat(sections));
    ui.clear(app); app.appendChild(wrap); app.appendChild(footer());
  }
  function toolCard(tool) {
    var card = el('a', { class: 'card', href: '#/tool/' + tool.id }, [el('div', { class: 'card-name' }, [el('span', null, tool.name)]), el('div', { class: 'card-desc' }, tool.description || '')]);
    card.dataset.search = (tool.name + ' ' + (tool.description || '') + ' ' + tool.category).toLowerCase();
    return card;
  }

  /* ---- tool page (form + documentation) --------------------------------- */
  function renderTool(id) {
    setActiveNav('home');
    var tool = MBT.getTool(id);
    if (!tool) return renderNotFound();
    if (MBT.log) MBT.log.event('Opened tool: ' + tool.name);
    var header = el('div', { class: 'tool-header' }, [el('div', { class: 'crumb' }, [el('a', { href: '#/' }, 'Tools'), ' / ' + tool.category]), el('h1', null, tool.name), tool.description ? el('p', null, tool.description) : null]);
    var mount = el('div', null);
    var wrap = el('div', { class: 'container view' }, [header, mount, tool.note ? el('div', { class: 'notice', html: tool.note }) : null, buildDocPanel(tool),
      el('p', { class: 'muted', style: 'margin-top:18px;font-size:.85rem' }, [el('a', { href: '#/workflow' }, 'Open workflow')])]);
    ui.clear(app); app.appendChild(wrap);
    ui.renderToolForm(tool, mount);
    app.appendChild(footer());
  }
  function buildDocPanel(tool) {
    if (!tool.doc) return null;
    return el('details', { class: 'panel doc-panel' }, [el('summary', null, 'Method and assumptions'), el('div', {class: 'doc-body', html: tool.doc})]);
  }

  /* ---- about ------------------------------------------------------------- */
  function renderAbout() {
    setActiveNav('about');
    var wrap = el('div', { class: 'container view' }, [
      el('div', { class: 'tool-header' }, [el('h1', null, 'About Worst Toolkit')]),
      el('div', { class: 'panel', style: 'max-width:760px' }, [
        el('h3', null, 'Working with tools'),
        el('p', null, ['Open a tool from the ', el('a', {href: '#/'}, 'directory'), ' to use it on its own. In the workflow, select Add node or press Space to search. Drag from an output socket to a compatible input. Workspaces save in this browser.']),
        el('button', {class: 'btn btn-sm', type: 'button', onclick: MBT.log.open}, 'Activity log'),
        el('h3', null, 'Sequence data'),
        el('p', null, 'Pasted sequences are processed in your browser. In Grab Flanking, Search reference sends your query to GGGenome. Fetch interval requests the selected coordinates from UCSC.'),
        el('h3', null, 'Calculation methods'),
        el('p', null, ['Each tool describes its units and assumptions under Method and assumptions. The ', el('a', {href: 'audit.html'}, 'node audit'), ' lists the reference checks and limitations for each tool.'])
      ])
    ]);
    ui.clear(app); app.appendChild(wrap); app.appendChild(footer());
  }
  function renderNotFound() { ui.clear(app); app.appendChild(el('div', { class: 'container view' }, [el('h1', null, 'Not found'), el('p', { class: 'muted' }, 'That page doesn’t exist. '), el('a', { class: 'btn', href: '#/' }, 'Back to tools')])); }
  function footer() { return el('footer', { class: 'footer' }, el('div', { class: 'container' }, [el('a', {href: '#/about'}, 'About Worst Toolkit'), ' · ', el('a', {href: 'audit.html'}, 'Methods and checks')])); }

  /* ---- router ------------------------------------------------------------ */
  function route() {
    var hash = location.hash.replace(/^#/, '') || '/';
    var parts = hash.split('/').filter(Boolean);
    window.scrollTo(0, 0);
    ['wfAddMenu', 'wfShortcuts'].forEach(function (id) { var panel = document.getElementById(id); if (panel) panel.remove(); });
    if (MBT.log) MBT.log.event('Navigate: ' + (hash || '/'));
    if (parts[0] === 'tool' && parts[1]) return renderTool(parts[1]);
    if (parts[0] === 'workflow') { setActiveNav('workflow'); return MBT.workflow.mount(app, { group: 'bio', label: 'Workflow' }); }
    if (parts[0] === 'coding') {
      history.replaceState(null, '', '#/workflow');
      setActiveNav('workflow');
      return MBT.workflow.mount(app);
    }
    if (parts[0] === 'about') return renderAbout();
    return renderHome();
  }
  window.addEventListener('hashchange', route);
  initTheme();
  if (MBT.log) MBT.log.info(SITE + ' ready — ' + MBT.tools.length + ' tools loaded.');
  route();
})(window.MBT);
