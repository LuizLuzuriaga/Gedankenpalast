/**
 * Gedanken Palast - Cultura
 * Biblioteca personal y lector por renglones: en móvil se desliza hacia abajo, en PC se abre como un libro.
 * Cada renglón es el mismo en todos los aparatos. La marca de lectura, las notas y los subrayados se guardan en
 * Supabase (ver acceso.js) y por eso aparecen igual en el móvil y en el PC.
 */
const Cultura = (() => {
    const COPIA = 'gedankenpalast.cultura.';
    const COLORES = { '#f2b33d': 'ámbar', '#4cb3f0': 'azul', '#5cc98a': 'verde' };
    const POR_PAGINA = 18;
    const root = document.getElementById('cultura');
    const sb = Acceso.sb;
    const ancho = window.matchMedia('(min-width: 900px)');

    let libro = null;          // { id, title, author, chapters, lines }
    let marca = 0;             // renglón (1…n) hasta el que se ha leído
    let anot = [];             // notas y subrayados
    let sel = null;            // { a, b } renglones elegidos
    let paginas = [], pliego = 0;
    let filas = new Map();     // renglón -> elemento en pantalla
    let notasAbiertas = false;
    let turno = 0;             // descarta respuestas de un libro que ya no está abierto

    const leer = (k) => { try { return localStorage.getItem(COPIA + k); } catch { return null; } };
    const guardar = (k, v) => {
        try { if (v == null) localStorage.removeItem(COPIA + k); else localStorage.setItem(COPIA + k, v); } catch { /* sin localStorage */ }
    };
    let tema = leer('tema') || 'noche';

    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const $ = (s) => root.querySelector(s);

    function aviso(texto) {
        let t = $('.cu-aviso');
        if (!t) { t = document.createElement('p'); t.className = 'cu-aviso'; t.setAttribute('role', 'alert'); root.appendChild(t); }
        t.textContent = texto;
        clearTimeout(t._fin);
        t._fin = setTimeout(() => t.remove(), 4500);
    }
    const SIN_GUARDAR = 'No se ha podido guardar. Revisa la conexión e inténtalo otra vez.';

    function mostrar() {
        root.hidden = false;
        root.dataset.tema = libro && ancho.matches ? tema : 'noche';
        document.documentElement.classList.add('en-cultura');
    }
    function cerrar() {
        turno++;
        libro = null; sel = null;
        root.hidden = true;
        root.innerHTML = '';
        document.documentElement.classList.remove('en-cultura');
        guardar('abierto', null);
    }

    // ---------------------------------------------------------------- Biblioteca
    async function biblioteca() {
        const mio = ++turno;
        libro = null; sel = null;
        mostrar();
        guardar('abierto', 'biblioteca');
        root.innerHTML = `<div class="cu-biblio">
            <header><button type="button" class="cu-boton" data-ac="cerrar">← Volver</button>
                <button type="button" class="cu-boton cu-suave" data-ac="salir">Cerrar sesión</button></header>
            <h2>Cultura</h2>
            <div class="cu-libros"><p class="cu-gris">Cargando…</p></div>
            <label class="cu-boton cu-fuerte cu-anadir">Añadir libro<input type="file" accept=".json,application/json" hidden></label>
        </div>`;
        const [libros, marcas] = sb ? await Promise.all([
            sb.from('books').select('id,title,author,total:lines->total,chapters:lines->chapters').order('created_at'),
            sb.from('reading_marks').select('book_id,line')
        ]) : [{ error: true }, {}];
        if (mio !== turno) return;
        const lista = $('.cu-libros');
        if (libros.error) { lista.innerHTML = '<p class="cu-gris">No se ha podido cargar la biblioteca. Revisa la conexión.</p>'; return; }
        const de = Object.fromEntries((marcas.data || []).map(m => [m.book_id, m.line]));
        lista.innerHTML = libros.data.map(l => {
            const m = de[l.id] || 0;
            const pct = l.total ? Math.round(m / l.total * 100) : 0;
            return `<article class="cu-libro">
                <h3>${esc(l.title)}</h3><p class="cu-gris">${esc(l.author)}</p>
                <p class="cu-donde">${m ? esc(sitio(l.chapters, m)) : 'Sin empezar'}</p>
                <div class="cu-barra"><i style="width:${pct}%"></i></div>
                <button type="button" class="cu-boton cu-fuerte" data-ac="abrir" data-id="${l.id}">${m ? 'Continuar' : 'Empezar'}</button>
                <button type="button" class="cu-boton cu-suave" data-ac="quitar" data-id="${l.id}" data-titulo="${esc(l.title)}">Quitar</button>
            </article>`;
        }).join('') || '<p class="cu-gris">Todavía no hay libros. Pulsa «Añadir libro» y elige el archivo del libro.</p>';
    }

    async function anadir(archivo) {
        try {
            const d = JSON.parse(await archivo.text());
            if (d.format !== 'gp-libro-1' || !d.title || !d.lines?.length || !d.chapters?.length) throw new Error('formato');
            aviso('Subiendo el libro…');
            const { error } = await sb.from('books').insert({
                title: d.title, author: d.author || null,
                lines: { total: d.lines.length, chapters: d.chapters, lines: d.lines }
            });
            if (error) { aviso(SIN_GUARDAR); return; }
            await Acceso.sincronizarLibros(); // recarga la web para pintar su estrella
        } catch {
            aviso('Ese archivo no es un libro preparado para Cultura.');
        }
    }

    async function quitar(id, titulo) {
        if (!confirm(`¿Quitar «${titulo}»? Se borran también su marca, sus notas y sus subrayados.`)) return;
        const { error } = await sb.from('books').delete().eq('id', id);
        if (error) { aviso(SIN_GUARDAR); return; }
        guardar('libro.' + id, null);
        await Acceso.sincronizarLibros();
    }

    // ---------------------------------------------------------------- Renglones y números
    const capituloDe = (chapters, n) => { let i = 0; while (chapters[i + 1] && chapters[i + 1].start <= n) i++; return i; };
    const enCapitulo = (chapters, n) => n - chapters[capituloDe(chapters, n)].start + 1;
    const sitio = (chapters, n) => `${chapters[capituloDe(chapters, n)].title} · línea ${enCapitulo(chapters, n)}`;

    function referencia(a, b) {
        const c = libro.chapters;
        const [, pa] = libro.lines[a - 1], [, pb] = libro.lines[b - 1];
        const cap = c[capituloDe(c, a)].title;
        const par = pa === pb ? `párrafo ${pa}` : `párrafos ${pa}–${pb}`;
        const lin = a === b ? `línea ${enCapitulo(c, a)}` : `líneas ${enCapitulo(c, a)}–${enCapitulo(c, b)}`;
        return `${cap} · ${par} · ${lin}`;
    }

    // ---------------------------------------------------------------- Abrir un libro
    async function abrir(id) {
        const mio = ++turno;
        sel = null; marca = 0; anot = []; notasAbiertas = false;
        libro = null;
        mostrar();
        guardar('abierto', id);
        root.innerHTML = '<p class="cu-cargando">Abriendo el libro…</p>';
        let datos = null;
        try { datos = JSON.parse(leer('libro.' + id)); } catch { /* copia rota */ }
        if (!datos && sb) {
            const { data } = await sb.from('books').select('id,title,author,lines').eq('id', id).maybeSingle();
            if (data) {
                datos = { id, title: data.title, author: data.author, chapters: data.lines.chapters, lines: data.lines.lines };
                guardar('libro.' + id, JSON.stringify(datos));
            }
        }
        if (mio !== turno) return;
        if (!datos) {
            root.innerHTML = '<div class="cu-cargando"><p>No se ha podido abrir el libro.</p><button type="button" class="cu-boton" data-ac="biblioteca">Ir a la biblioteca</button></div>';
            return;
        }
        libro = datos;
        const bien = await traerMarcas(mio);
        if (mio !== turno) return;
        if (document.fonts) await document.fonts.load('17px Literata').catch(() => {});
        if (mio !== turno) return;
        pintarLibro(true);
        if (!bien) aviso('Sin conexión: no se ven tu marca ni tus notas.');
    }

    async function traerMarcas(mio) {
        if (!sb || !libro) return false;
        const [m, a] = await Promise.all([
            sb.from('reading_marks').select('line').eq('book_id', libro.id).maybeSingle(),
            sb.from('annotations').select('*').eq('book_id', libro.id).order('start_line')
        ]);
        if (mio !== turno || m.error || a.error) return false;
        marca = m.data ? m.data.line : 0;
        anot = a.data;
        return true;
    }

    // ---------------------------------------------------------------- Pintar
    // La letra se ajusta para que el renglón más largo quepa entero: así cada línea es igual en todos los aparatos
    function medidas() {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.font = '100px Literata, Georgia, serif';
        const em = libro.lines.reduce((max, l) => Math.max(max, ctx.measureText(l[2]).width), 0) / 100 + 0.1;
        let letra, fila;
        if (ancho.matches) {
            fila = Math.max(21, Math.min(32, Math.floor((innerHeight - 64 - 84 - 64) / POR_PAGINA)));
            const lado = (innerWidth - 260 - 130) / 2 - 92; // hueco para el texto en cada página
            letra = Math.min(17, fila * 0.56, lado / em);
            root.style.setProperty('--pagina', `${Math.ceil(letra * em) + 92}px`);
        } else {
            letra = Math.min(18, (root.clientWidth - 72) / em);
            fila = Math.round(Math.max(30, letra * 1.9));
        }
        root.style.setProperty('--letra', `${letra.toFixed(2)}px`);
        root.style.setProperty('--fila', `${fila}px`);
    }

    function filaHtml(n) {
        const [ci, p, texto] = libro.lines[n - 1];
        const antes = libro.lines[n - 2];
        const inicio = !antes || antes[0] !== ci || antes[1] !== p;
        return `<div class="cu-fila" data-n="${n}">
            <span class="cu-par">${inicio ? p : ''}</span><span class="cu-num">${enCapitulo(libro.chapters, n)}</span>
            <button type="button" class="cu-texto" aria-pressed="false"><span>${esc(texto)}</span></button>
        </div>`;
    }
    const titulo = (ci) => `<h3 class="cu-capitulo" data-cap="${ci}">${esc(libro.chapters[ci].title)}</h3>`;
    const fin = (ci) => (libro.chapters[ci + 1] ? libro.chapters[ci + 1].start - 1 : libro.lines.length);

    // En PC cada capítulo empieza en página nueva; el título ocupa dos renglones
    function paginar() {
        paginas = [];
        libro.chapters.forEach((c, ci) => {
            let n = c.start, hueco = POR_PAGINA - 2, primera = true;
            while (n <= fin(ci)) {
                const hasta = Math.min(fin(ci), n + hueco - 1);
                paginas.push({ ci, desde: n, hasta, primera });
                n = hasta + 1; hueco = POR_PAGINA; primera = false;
            }
        });
    }
    const paginaDe = (n) => Math.max(0, paginas.findIndex(p => n >= p.desde && n <= p.hasta));
    const rango = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

    function pintarLibro(irAMarca, verLinea) {
        mostrar();
        medidas();
        const pc = ancho.matches;
        const destino = verLinea || (irAMarca ? marca : 0);
        const temas = [['noche', 'Noche'], ['sepia', 'Sepia'], ['dia', 'Día']];
        root.innerHTML = `<div class="cu-lector ${pc ? 'es-pc' : 'es-movil'}">
            <header class="cu-cabecera">
                <button type="button" class="cu-boton" data-ac="biblioteca" aria-label="Volver a la biblioteca">←<span class="cu-solo-pc"> Cultura</span></button>
                <p class="cu-titulo"><strong>${esc(libro.title)}</strong><span class="cu-cap"></span></p>
                <span class="cu-leido"></span>
                ${pc ? `<div class="cu-temas">${temas.map(([k, v]) => `<button type="button" class="cu-boton${k === tema ? ' is-on' : ''}" data-tema="${k}">${v}</button>`).join('')}</div>` : ''}
                <button type="button" class="cu-boton" data-ac="marca">Mi marca</button>
                ${pc ? '' : '<button type="button" class="cu-boton" data-ac="notas">Notas <span class="cu-cuantas"></span></button>'}
                <div class="cu-barra"><i></i></div>
            </header>
            <div class="cu-cuerpo">
                <main class="cu-principal">
                    ${pc ? `<div class="cu-pliego">
                        <button type="button" class="cu-boton cu-flecha" data-ac="antes" aria-label="Página anterior">‹</button>
                        <div class="cu-paginas"></div>
                        <button type="button" class="cu-boton cu-flecha" data-ac="despues" aria-label="Página siguiente">›</button>
                    </div>` : `<div class="cu-rollo">${libro.chapters.map((c, ci) => titulo(ci) + rango(c.start, fin(ci)).map(filaHtml).join('')).join('')}
                        <p class="cu-final">Fin</p></div>`}
                    <div class="cu-acciones"></div>
                </main>
                <aside class="cu-notas"${pc || notasAbiertas ? '' : ' hidden'}></aside>
            </div>
        </div>`;
        if (pc) {
            paginar();
            pliego = Math.floor(paginaDe(destino || 1) / 2);
            pintarPliego();
        } else {
            indexar();
            const rollo = $('.cu-rollo');
            rollo.addEventListener('scroll', capituloVisible, { passive: true });
            if (destino) filas.get(destino)?.scrollIntoView({ block: 'center' });
            capituloVisible();
        }
        refrescar();
    }

    function indexar() { filas = new Map([...root.querySelectorAll('.cu-fila')].map(f => [Number(f.dataset.n), f])); }

    function pintarPliego() {
        const dos = [paginas[pliego * 2], paginas[pliego * 2 + 1]];
        $('.cu-paginas').innerHTML = dos.map((p, i) => `<div class="cu-pagina">${p
            ? (p.primera ? titulo(p.ci) : '') + rango(p.desde, p.hasta).map(filaHtml).join('') + `<span class="cu-folio">${pliego * 2 + i + 1}</span>`
            : ''}</div>`).join('');
        indexar();
        $('.cu-cap').textContent = libro.chapters[dos[0].ci].title;
        $('[data-ac="antes"]').disabled = pliego === 0;
        $('[data-ac="despues"]').disabled = (pliego + 1) * 2 >= paginas.length;
    }

    function capituloVisible() {
        const rollo = $('.cu-rollo');
        if (!rollo) return;
        let ci = 0;
        rollo.querySelectorAll('.cu-capitulo').forEach(h => { if (h.offsetTop - rollo.scrollTop < 80) ci = Number(h.dataset.cap); });
        $('.cu-cap').textContent = libro.chapters[ci].title;
    }

    function pasar(d) {
        const nuevo = pliego + d;
        if (nuevo < 0 || nuevo * 2 >= paginas.length) return;
        pliego = nuevo; sel = null;
        pintarPliego();
        refrescar();
    }

    function irA(n) {
        if (ancho.matches) { pliego = Math.floor(paginaDe(n) / 2); pintarPliego(); }
        else filas.get(n)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        refrescar();
    }

    const elegidas = () => sel && [Math.min(sel.a, sel.b), Math.max(sel.a, sel.b)];

    // Marca, selección, subrayados y notas sobre los renglones que hay en pantalla
    function refrescar(conservarEditor) {
        if (!libro) return;
        const color = new Map(), conNota = new Set();
        anot.forEach(x => {
            if (x.color) for (let n = x.start_line; n <= x.end_line; n++) color.set(n, x.color);
            if (x.note) conNota.add(x.end_line);
        });
        const e = elegidas();
        filas.forEach((f, n) => {
            const on = !!e && n >= e[0] && n <= e[1];
            f.classList.toggle('es-leida', n <= marca);
            f.classList.toggle('es-marca', n === marca);
            f.classList.toggle('es-elegida', on);
            f.classList.toggle('es-subrayada', color.has(n));
            f.classList.toggle('con-nota', conNota.has(n));
            f.style.setProperty('--subrayado', color.get(n) || 'transparent');
            f.lastElementChild.setAttribute('aria-pressed', String(on));
        });
        const c = libro.chapters;
        $('.cu-leido').textContent = marca ? `Leído: línea ${enCapitulo(c, marca)} de ${c[capituloDe(c, marca)].title}` : 'Sin marca';
        $('.cu-cabecera .cu-barra i').style.width = `${marca / libro.lines.length * 100}%`;
        const notas = anot.filter(x => x.note);
        const cuantas = $('.cu-cuantas');
        if (cuantas) cuantas.textContent = notas.length || '';
        $('.cu-notas').innerHTML = `<h4>Mis notas</h4>` + (notas.map(x => `<article class="cu-nota">
            <button type="button" class="cu-ref" data-ir="${x.start_line}">${esc(referencia(x.start_line, x.end_line))}</button>
            <p>${esc(x.note)}</p>
            <div><button type="button" class="cu-mini" data-editar="${x.id}">Editar</button><button type="button" class="cu-mini" data-borrar="${x.id}">Borrar</button></div>
        </article>`).join('') || '<p class="cu-gris">Elige una línea y pulsa «Añadir nota».</p>')
            + (ancho.matches ? '' : '<button type="button" class="cu-boton" data-ac="notas">Cerrar</button>');
        if (!conservarEditor) pintarAcciones();
    }

    function pintarAcciones() {
        const caja = $('.cu-acciones');
        const e = elegidas();
        if (!e) { caja.innerHTML = ''; return; }
        const c = libro.chapters;
        const etiqueta = e[0] === e[1] ? `Línea ${enCapitulo(c, e[0])}` : `Líneas ${enCapitulo(c, e[0])}–${enCapitulo(c, e[1])}`;
        const subrayada = anot.some(x => x.color && x.start_line <= e[1] && x.end_line >= e[0]);
        caja.innerHTML = `<div class="cu-menu">
            <div class="cu-menu-cabeza"><span>${etiqueta}</span><button type="button" class="cu-mini" data-ac="soltar">Cerrar</button></div>
            <button type="button" class="cu-boton cu-fuerte" data-ac="leido">Leí hasta aquí</button>
            <div class="cu-colores">${Object.entries(COLORES).map(([hex, nombre]) =>
                `<button type="button" class="cu-color" style="background:${hex}" data-color="${hex}" aria-label="Subrayar en ${nombre}"></button>`).join('')}
                ${subrayada ? '<button type="button" class="cu-mini" data-ac="borrar-subrayado">Quitar</button>' : ''}</div>
            <button type="button" class="cu-boton" data-ac="nota">Añadir nota</button>
            <button type="button" class="cu-boton" data-ac="parrafo">Párrafo entero</button>
        </div>`;
    }

    // ---------------------------------------------------------------- Guardar
    async function marcarLeido() {
        const n = elegidas()[1], id = libro.id;
        const { error } = await sb.from('reading_marks')
            .upsert({ book_id: id, line: n, updated_at: new Date().toISOString() }, { onConflict: 'user_id,book_id' });
        if (error) { aviso(SIN_GUARDAR); return; }
        if (libro?.id !== id) return;
        marca = n; sel = null;
        refrescar();
    }

    // Quita el color de las líneas elegidas; lo que quede fuera de un subrayado anterior se conserva
    async function colorear(color) {
        const [a, b] = elegidas(), id = libro.id;
        const viejos = anot.filter(x => x.color && x.start_line <= b && x.end_line >= a);
        const nuevos = [];
        viejos.forEach(x => {
            if (x.start_line < a) nuevos.push({ book_id: id, start_line: x.start_line, end_line: a - 1, color: x.color });
            if (x.end_line > b) nuevos.push({ book_id: id, start_line: b + 1, end_line: x.end_line, color: x.color });
        });
        if (color) nuevos.push({ book_id: id, start_line: a, end_line: b, color });
        // Primero se añade y luego se borra: si algo falla, no se pierde lo que ya estaba
        if (nuevos.length) {
            const { error } = await sb.from('annotations').insert(nuevos);
            if (error) { aviso(SIN_GUARDAR); return; }
        }
        if (viejos.length) {
            const { error } = await sb.from('annotations').delete().in('id', viejos.map(x => x.id));
            if (error) aviso(SIN_GUARDAR);
        }
        sel = null;
        await traerMarcas(turno);
        refrescar();
    }

    function editarNota(nota) {
        const [a, b] = nota ? [nota.start_line, nota.end_line] : elegidas();
        const id = libro.id;
        const d = document.createElement('dialog');
        d.className = 'cu-dialogo';
        d.innerHTML = `<form method="dialog">
            <label>${esc(referencia(a, b))}<textarea rows="5" required maxlength="4000" placeholder="Escribe tu nota">${esc(nota?.note)}</textarea></label>
            <div><button type="button" class="cu-boton">Cancelar</button><button type="submit" class="cu-boton cu-fuerte">Guardar</button></div>
        </form>`;
        root.appendChild(d);
        d.querySelector('button[type="button"]').addEventListener('click', () => d.close());
        d.addEventListener('close', () => d.remove());
        d.querySelector('form').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const note = d.querySelector('textarea').value.trim();
            if (!note) return;
            const { error } = nota
                ? await sb.from('annotations').update({ note }).eq('id', nota.id)
                : await sb.from('annotations').insert({ book_id: id, start_line: a, end_line: b, note });
            if (error) { aviso(SIN_GUARDAR); return; }
            d.close();
            sel = null;
            await traerMarcas(turno);
            refrescar();
        });
        d.showModal();
        d.querySelector('textarea').focus();
    }

    async function borrarNota(id) {
        if (!confirm('¿Borrar esta nota?')) return;
        const { error } = await sb.from('annotations').delete().eq('id', id);
        if (error) { aviso(SIN_GUARDAR); return; }
        anot = anot.filter(x => String(x.id) !== id);
        refrescar();
    }

    // ---------------------------------------------------------------- Pulsaciones
    function tocar(n) {
        // Un toque elige una línea; el segundo, el tramo hasta ella; el siguiente empieza de nuevo
        if (!sel || sel.a !== sel.b) sel = sel && n >= elegidas()[0] && n <= elegidas()[1] ? null : { a: n, b: n };
        else sel = sel.a === n ? null : { a: sel.a, b: n };
        refrescar();
        // En móvil el menú sube desde abajo: la línea tocada no debe quedar escondida
        if (!ancho.matches) filas.get(n)?.scrollIntoView({ block: 'nearest' });
    }

    const ACCIONES = {
        cerrar,
        salir: () => Acceso.salir(),
        biblioteca,
        abrir: (b) => abrir(b.dataset.id),
        quitar: (b) => quitar(b.dataset.id, b.dataset.titulo),
        marca: () => marca ? irA(marca) : aviso('Aún no has marcado hasta dónde has leído.'),
        antes: () => pasar(-1),
        despues: () => pasar(1),
        notas: () => { notasAbiertas = !notasAbiertas; $('.cu-notas').hidden = !notasAbiertas; },
        soltar: () => { sel = null; refrescar(); },
        leido: marcarLeido,
        'borrar-subrayado': () => colorear(null),
        nota: () => editarNota(null),
        parrafo: () => {
            const [ci, p] = libro.lines[elegidas()[0] - 1];
            const suyas = [];
            libro.lines.forEach((l, i) => { if (l[0] === ci && l[1] === p) suyas.push(i + 1); });
            sel = { a: suyas[0], b: suyas[suyas.length - 1] };
            refrescar();
        }
    };

    root.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.ac) ACCIONES[b.dataset.ac](b);
        else if (b.classList.contains('cu-texto')) tocar(Number(b.parentElement.dataset.n));
        else if (b.dataset.color) colorear(b.dataset.color);
        else if (b.dataset.tema) {
            tema = b.dataset.tema;
            guardar('tema', tema);
            root.dataset.tema = tema;
            root.querySelectorAll('[data-tema].cu-boton').forEach(x => x.classList.toggle('is-on', x === b));
        } else if (b.dataset.ir) {
            if (!ancho.matches) ACCIONES.notas();
            irA(Number(b.dataset.ir));
        } else if (b.dataset.editar) editarNota(anot.find(x => String(x.id) === b.dataset.editar));
        else if (b.dataset.borrar) borrarNota(b.dataset.borrar);
    });
    root.addEventListener('change', (e) => { if (e.target.type === 'file' && e.target.files[0]) anadir(e.target.files[0]); });

    // Con el lector abierto, el teclado es suyo y no del atlas que hay detrás
    window.addEventListener('keydown', (e) => {
        if (root.hidden || document.documentElement.classList.contains('bloqueada')) return;
        e.stopImmediatePropagation();
        if ($('dialog[open]')) return;
        if (e.key === 'Escape') {
            if (sel) ACCIONES.soltar(); else if (libro) biblioteca(); else cerrar();
        } else if (libro && ancho.matches && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
            pasar(e.key === 'ArrowRight' ? 1 : -1);
        }
    }, true);

    // Al cambiar el tamaño se vuelve a ajustar la letra sin perder el sitio
    let espera = null, anchoVisto = innerWidth, altoVisto = innerHeight;
    window.addEventListener('resize', () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
            // En el móvil, la barra del navegador cambia la altura al deslizar: no se repinta por eso
            const cambia = innerWidth !== anchoVisto || (ancho.matches && innerHeight !== altoVisto);
            anchoVisto = innerWidth; altoVisto = innerHeight;
            if (!cambia || !libro || !filas.size) return;
            const primera = ancho.matches && paginas[pliego * 2] ? paginas[pliego * 2].desde : lineaArriba();
            pintarLibro(false, primera);
        }, 200);
    });
    function lineaArriba() {
        const rollo = $('.cu-rollo');
        if (!rollo) return marca || 1;
        const medio = rollo.getBoundingClientRect().top + rollo.clientHeight / 2;
        for (const [n, f] of filas) if (f.getBoundingClientRect().bottom > medio) return n;
        return marca || 1;
    }

    // Al volver a la pestaña se traen la marca y las notas puestas desde otro aparato
    document.addEventListener('visibilitychange', async () => {
        if (!document.hidden && libro && filas.size && await traerMarcas(turno) && !$('dialog[open]')) refrescar();
    });

    document.getElementById('cultura-tab').addEventListener('click', biblioteca);
    // Vuelve a donde estabas, igual que hace el resto de la web
    const abierto = leer('abierto');
    if (abierto && !document.documentElement.classList.contains('bloqueada')) {
        if (abierto === 'biblioteca') biblioteca(); else abrir(abierto);
    }

    return { abrir, biblioteca, cerrar };
})();
