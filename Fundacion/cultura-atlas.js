/**
 * Gedanken Palast - Rama Cultura en el atlas
 * Cada libro es un tema más del cúmulo «cul». Los títulos no están en el código: se leen de la copia que este
 * aparato guarda tras iniciar sesión (ver acceso.js). Sin libros, el cúmulo aparece vacío.
 */
(() => {
    let libros = [];
    try { libros = JSON.parse(localStorage.getItem('gedankenpalast.cultura.libros')) || []; } catch { /* sin copia */ }
    if (!libros.length) return;
    const temas = libros.map(l => ({
        id: `libro_${l.id}`, cluster: 'cul', name: l.title, book: l.id,
        desc: l.author ? `Libro de ${l.author}.` : 'Libro.'
    }));
    TOPICS.push(...temas);
    BRANCHES.push({ id: 'rama_libros', cluster: 'cul', name: 'Libros', topics: temas.map(t => t.id) });
})();
