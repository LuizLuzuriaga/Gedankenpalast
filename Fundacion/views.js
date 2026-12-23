/**
 * Gedanken Palast - Modos de vista
 * Índice, Tabla y Tarjetas: el mismo atlas que el cosmos, en forma de lista para llegar rápido a un tema.
 * Pintan los temas en #view-root con los mismos filtros y buscador que el cosmos; al pulsar un tema se abre
 * su página. Cada tema muestra su estado de estudio (por estudiar, estudiando, dominado), que en la tabla se
 * cambia con un clic. main.js llama a Vistas.init() con los datos y a Vistas.render() al cambiar algo.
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
    const listed = (t) => Boolean(t.book) || (Boolean(t.cluster) && opts.resources(t.id).includes('Guía'));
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

    const typeOf = (t) => t.book ? 'Libro' : t.method ? 'Método' : 'Tema';

    // Estado de estudio: icono (círculo vacío, medio o lleno) y nombre, como en la página del tema
    const studyIcon = (t) => {
        if (t.book) return '';
        const k = opts.study(t.id);
        return `<span class="st-icon is-${k}" role="img" aria-label="${opts.studyNames[k]}" title="${opts.studyNames[k]}"></span>`;
    };
    function progress(list) {
        const n = [0, 0, 0];
        list.filter(t => !t.book).forEach(t => { n[opts.study(t.id)] += 1; });
        const plural = (k, one, many) => `${n[k]} ${n[k] === 1 ? one : many}`;
        return `${plural(2, 'dominado', 'dominados')} · ${plural(1, 'estudiando', 'estudiando')} · ${plural(0, 'por estudiar', 'por estudiar')}`;
    }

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
            <div class="vw-heading">
                <h2 class="vw-title">${TITLES[mode]} <span class="vw-count num">${list.length}</span></h2>
                <p class="vw-progress">${progress(all)}</p>
            </div>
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
                        ${studyIcon(t)}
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
            links: (a, b) => (opts.links(a.id) - opts.links(b.id)) || byName(a, b),
            study: (a, b) => (opts.study(a.id) - opts.study(b.id)) || byName(a, b)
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
                ${th('name', 'Tema', '34%')}
                ${th('study', 'Estado', '15%')}
                ${th('area', 'Área', '19%')}
                <th scope="col" style="width:8%" class="vw-col-extra">Tipo</th>
                <th scope="col" style="width:15%" class="vw-col-extra">Recursos</th>
                ${th('links', 'Conexiones', '9%', 'is-num vw-col-links')}
            </tr></thead>
            <tbody>${sorted(list).map(t => `
                <tr data-id="${t.id}"${t.id === selected ? ' class="is-selected"' : ''}>
                    <th scope="row"><button type="button" class="vw-link" data-id="${t.id}">${esc(t.name)}</button>${eventBadge(t)}</th>
                    <td>${t.book ? '<span class="vw-muted">—</span>' : `<button type="button" class="vw-study" data-study="${t.id}" title="Cambiar estado">${studyIcon(t)}<span class="vw-study-name">${opts.studyNames[opts.study(t.id)]}</span></button>`}</td>
                    <td><span class="vw-area" style="--hue:${opts.hueOf(t)}"><span class="dot"></span>${esc(opts.groupName(t))}</span></td>
                    <td class="vw-muted vw-col-extra">${typeOf(t)}</td>
                    <td class="vw-muted vw-col-extra">${esc(extras(t).join(' · ') || '—')}</td>
                    <td class="vw-muted is-num num vw-col-links">${opts.links(t.id)}</td>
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
                <span class="vw-card-scope"><span class="dot"></span><span class="vw-card-area">${esc(opts.groupName(t))} · ${typeOf(t)}</span>${eventBadge(t)}
                    ${t.book ? '' : `<span class="vw-card-study">${studyIcon(t)}${opts.studyNames[opts.study(t.id)]}</span>`}</span>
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
        // En la tabla, el estado se cambia en su sitio: por estudiar → estudiando → dominado → por estudiar
        const study = e.target.closest('[data-study]');
        if (study) {
            const id = study.dataset.study;
            opts.setStudy(id, (opts.study(id) + 1) % 3);
            return;
        }
        const chip = e.target.closest('[data-cluster]');
        if (chip) {
            ui.cluster = chip.dataset.cluster || null;
            render();
            return;
        }
        const sort = e.target.closest('[data-sort]');
        if (sort) {
            const key = sort.dataset.sort;
            ui.sort = ui.sort.key === key ? { key, dir: -ui.sort.dir } : { key, dir: key === 'links' || key === 'study' ? -1 : 1 };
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
