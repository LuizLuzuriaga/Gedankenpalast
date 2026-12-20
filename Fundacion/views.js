/**
 * Gedanken Palast - Modos de vista
 * Índice, Tabla y Tarjetas: el mismo atlas que el cosmos, en forma de lista para llegar rápido a un tema.
 * Pintan los temas en #view-root con los mismos filtros y buscador que el cosmos; al pulsar un tema se abre
 * su panel como en el cosmos. main.js llama a Vistas.init() con los datos y a Vistas.render() al cambiar algo.
 */

const Vistas = (() => {
    const TITLES = { indice: 'Índice', tabla: 'Tabla', tarjetas: 'Tarjetas' };
    let opts = null;
    let root = null;
    let mode = null;
    const ui = {
        cluster: null,                 // cúmulo elegido en la vista (null: todos)
        sort: { key: 'area', dir: 1 }  // orden de la tabla
    };

    const esc = (s) => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const normalise = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    // --- Datos visibles: filtros del cosmos + cúmulo de la vista + texto del buscador ---
    // Solo los temas de los cúmulos que tienen guía: el resto sigue en el cosmos y en el buscador.
    function groupOf(t) { return t.cluster; }
    const listed = (t) => Boolean(t.cluster) && opts.resources(t.id).includes('Guía');
    // Todos los temas de la lista tienen guía, así que se muestran solo los demás recursos.
    const extras = (t) => opts.resources(t.id).filter(r => r !== 'Guía');

    function visibleTopics() {
        const words = normalise(opts.query()).split(/\s+/).filter(Boolean);
        return opts.topics.filter(t => listed(t) && opts.matches(t)
            && (!ui.cluster || groupOf(t) === ui.cluster)
            && words.every(w => normalise(`${t.name} ${t.desc} ${opts.groupName(t)}`).includes(w)));
    }

    function groups() {
        return opts.clusters.map(c => ({ id: c.id, name: c.name, hue: c.hue }));
    }

    const typeOf = (t) => t.method ? 'Método' : 'Tema';

    function eventBadge(t) {
        const when = opts.nextEvent(t.id);
        return when ? `<span class="vw-event">${esc(when)}</span>` : '';
    }

    function tags(t) {
        return extras(t).map(r => `<span class="vw-tag">${esc(r)}</span>`).join('');
    }

    // --- Cabecera común: título, número de temas y cúmulos ---
    function header(list) {
        const all = opts.topics.filter(t => listed(t) && opts.matches(t));
        const chip = (id, name, hue, count) => `
            <button type="button" class="chip vw-chip${ui.cluster === id ? ' is-on' : ''}" data-cluster="${id || ''}" aria-pressed="${ui.cluster === id}">
                ${hue ? `<span class="dot" style="--hue:${hue}"></span>` : ''}${esc(name)} <span class="num">${count}</span>
            </button>`;
        return `<header class="vw-head">
            <h2 class="vw-title">${TITLES[mode]} <span class="vw-count num">${list.length}</span></h2>
            <div class="vw-chips" role="group" aria-label="Cúmulos">
                ${chip(null, 'Todo', null, all.length)}
                ${opts.clusters.map(c => [c, all.filter(t => t.cluster === c.id).length])
                    .filter(([c, n]) => n || ui.cluster === c.id)
                    .map(([c, n]) => chip(c.id, c.name, c.hue, n)).join('')}
            </div>
        </header>`;
    }

    // --- Índice: una columna por cúmulo, como el índice de un libro ---
    function renderIndice(list) {
        const selected = opts.selected();
        return `<div class="vw-index">${groups().map(g => {
            const items = list.filter(t => groupOf(t) === g.id).sort((a, b) => a.name.localeCompare(b.name, 'es'));
            if (!items.length) return '';
            return `<section class="vw-group" style="--hue:${g.hue}">
                <h3 class="vw-group-title"><span class="dot"></span>${esc(g.name)} <span class="num">${items.length}</span></h3>
                <ul class="vw-list">${items.map(t => `
                    <li><button type="button" class="vw-row${t.id === selected ? ' is-selected' : ''}" data-id="${t.id}">
                        <span class="vw-row-name">${esc(t.name)}${t.method && t.cluster ? '<span class="vw-kind">método</span>' : ''}</span>
                        ${eventBadge(t)}
                        <span class="vw-row-meta">${esc(extras(t).join(' · '))}</span>
                    </button></li>`).join('')}
                </ul>
            </section>`;
        }).join('')}</div>`;
    }

    // --- Tabla: filas que se ordenan por columna ---
    function sorted(list) {
        const order = Object.fromEntries(groups().map((g, i) => [g.id, i]));
        const { key, dir } = ui.sort;
        const byName = (a, b) => a.name.localeCompare(b.name, 'es');
        const cmp = {
            name: byName,
            area: (a, b) => (order[groupOf(a)] - order[groupOf(b)]) || byName(a, b),
            links: (a, b) => (opts.links(a.id) - opts.links(b.id)) || byName(a, b)
        }[key];
        return list.slice().sort((a, b) => dir * cmp(a, b));
    }

    function renderTabla(list) {
        const selected = opts.selected();
        const th = (key, label, width, cls = '') => {
            const on = ui.sort.key === key;
            const arrow = on ? (ui.sort.dir > 0 ? ' ↑' : ' ↓') : '';
            return `<th scope="col" style="width:${width}" class="${cls}" aria-sort="${on ? (ui.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}">
                <button type="button" class="vw-sort" data-sort="${key}">${label}${arrow}</button></th>`;
        };
        return `<div class="vw-table-wrap"><table class="vw-table">
            <thead><tr>
                ${th('name', 'Tema', '40%')}
                ${th('area', 'Área', '22%')}
                <th scope="col" style="width:10%" class="vw-col-extra">Tipo</th>
                <th scope="col" style="width:18%" class="vw-col-extra">Recursos</th>
                ${th('links', 'Conexiones', '10%', 'is-num')}
            </tr></thead>
            <tbody>${sorted(list).map(t => `
                <tr data-id="${t.id}"${t.id === selected ? ' class="is-selected"' : ''}>
                    <th scope="row"><button type="button" class="vw-link" data-id="${t.id}">${esc(t.name)}</button>${eventBadge(t)}</th>
                    <td><span class="vw-area" style="--hue:${opts.hueOf(t)}"><span class="dot"></span>${esc(opts.groupName(t))}</span></td>
                    <td class="vw-muted vw-col-extra">${typeOf(t)}</td>
                    <td class="vw-muted vw-col-extra">${esc(extras(t).join(' · ') || '—')}</td>
                    <td class="vw-muted is-num num">${opts.links(t.id)}</td>
                </tr>`).join('')}
            </tbody>
        </table></div>`;
    }

    // --- Tarjetas: una ficha por tema con su descripción ---
    function renderTarjetas(list) {
        const selected = opts.selected();
        const order = Object.fromEntries(groups().map((g, i) => [g.id, i]));
        const items = list.slice().sort((a, b) => (order[groupOf(a)] - order[groupOf(b)]) || a.name.localeCompare(b.name, 'es'));
        return `<div class="vw-cards">${items.map(t => `
            <button type="button" class="vw-card${t.id === selected ? ' is-selected' : ''}" data-id="${t.id}" style="--hue:${opts.hueOf(t)}">
                <span class="vw-card-scope"><span class="dot"></span>${esc(opts.groupName(t))} · ${typeOf(t)}${eventBadge(t)}</span>
                <span class="vw-card-name">${esc(t.name)}</span>
                <span class="vw-card-desc">${esc(t.desc || '')}</span>
                <span class="vw-tags">${tags(t)}</span>
            </button>`).join('')}</div>`;
    }

    function render(nextMode) {
        if (nextMode) mode = nextMode;
        if (!opts || !TITLES[mode]) return;
        const list = visibleTopics();
        const body = !list.length
            ? `<p class="vw-empty">Ningún tema coincide con el buscador o los filtros.</p>`
            : mode === 'indice' ? renderIndice(list) : mode === 'tabla' ? renderTabla(list) : renderTarjetas(list);
        const scroll = root.scrollTop;
        root.innerHTML = header(list) + body;
        root.scrollTop = scroll;
    }

    function onClick(e) {
        const chip = e.target.closest('[data-cluster]');
        if (chip) {
            ui.cluster = chip.dataset.cluster || null;
            render();
            return;
        }
        const sort = e.target.closest('[data-sort]');
        if (sort) {
            const key = sort.dataset.sort;
            ui.sort = ui.sort.key === key ? { key, dir: -ui.sort.dir } : { key, dir: key === 'links' ? -1 : 1 };
            render();
            return;
        }
        const item = e.target.closest('[data-id]');
        if (item) opts.onTopic(item.dataset.id);
    }

    function init(options) {
        opts = options;
        root = document.getElementById('view-root');
        root.addEventListener('click', onClick);
    }

    return {
        init,
        render,
        titleOf: (m) => TITLES[m] || ''
    };
})();
