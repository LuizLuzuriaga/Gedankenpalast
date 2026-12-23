/**
 * Gedanken Palast - Acceso
 * Contraseña de entrada con Supabase Auth. La sesión se guarda en el aparato, así que solo se pide la primera
 * vez (o si se cierra la sesión). La pantalla va encima de la web: no cambia la esfera ni la vista recordada.
 * La clave de abajo es la pública («publishable»): los datos los protegen las reglas RLS de la base de datos.
 */
const Acceso = (() => {
    const URL_SB = 'https://vgmbixacmoxhtshpooaa.supabase.co';
    const CLAVE_PUBLICA = 'sb_publishable_Idi0LIi0nP0lPfcPx4jcYg_Vz7jXE8L';
    const COPIA = 'gedankenpalast.cultura.';
    const sb = window.supabase ? window.supabase.createClient(URL_SB, CLAVE_PUBLICA) : null;
    const puerta = document.getElementById('puerta');
    const form = document.getElementById('puerta-form');
    const aviso = document.getElementById('puerta-aviso');

    const cerrar = () => document.documentElement.classList.remove('bloqueada');
    function pedir() {
        document.documentElement.classList.add('bloqueada');
        document.activeElement && document.activeElement.blur();
    }

    // Mientras se pide la contraseña, los atajos de teclado de la web no actúan
    window.addEventListener('keydown', (e) => {
        if (document.documentElement.classList.contains('bloqueada') && !puerta.contains(e.target)) e.stopImmediatePropagation();
    }, true);

    // Copia local de la lista de libros, para pintar sus estrellas al abrir la web
    async function sincronizarLibros() {
        if (!sb) return;
        const { data, error } = await sb.from('books').select('id,title,author').order('created_at');
        if (error || !data) return;
        const nueva = JSON.stringify(data);
        let vieja = '[]';
        try { vieja = localStorage.getItem(COPIA + 'libros') || '[]'; } catch { return; }
        if (nueva === vieja) return;
        try { localStorage.setItem(COPIA + 'libros', nueva); } catch { return; }
        location.reload();
    }

    function borrarCopias() {
        try {
            Object.keys(localStorage).filter(k => k.startsWith(COPIA)).forEach(k => localStorage.removeItem(k));
        } catch { /* sin localStorage */ }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb) { aviso.textContent = 'No se ha podido cargar el acceso. Revisa la conexión y recarga.'; return; }
        const boton = form.querySelector('button');
        boton.disabled = true;
        aviso.textContent = '';
        // La función «entrar» de Supabase conoce el correo del único usuario: aquí solo viaja la contraseña
        let error = null;
        try {
            const r = await fetch(URL_SB + '/functions/v1/entrar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', apikey: CLAVE_PUBLICA },
                body: JSON.stringify({ password: form.password.value })
            });
            if (r.ok) ({ error } = await sb.auth.setSession(await r.json()));
            else error = { status: r.status };
        } catch (fallo) {
            error = fallo;
        }
        boton.disabled = false;
        if (error) {
            aviso.textContent = error.status === 401 ? 'La contraseña no es correcta.'
                : 'No se ha podido entrar. Si llevas días sin usar la web, puede que Supabase esté en pausa.';
            return;
        }
        form.reset();
        cerrar();
        sincronizarLibros();
    });

    if (sb) {
        sb.auth.getSession().then(({ data }) => { if (data.session) { cerrar(); sincronizarLibros(); } });
        sb.auth.onAuthStateChange((evento) => { if (evento === 'SIGNED_OUT') { borrarCopias(); pedir(); } });
    }

    return {
        sb,
        salir: async () => { if (sb) await sb.auth.signOut({ scope: 'local' }); location.reload(); },
        sincronizarLibros
    };
})();
