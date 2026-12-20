/**
 * Gedanken Palast - Eventos publicados
 * Los añade el autor y los ve cualquier visitante de la web; en la agenda son de solo lectura.
 * Si `topic` (un id de atlas.js o knowledgeData.js) tiene un evento en los próximos 30 días, ese tema late en el cosmos.
 *
 * Formato: { id, title, date: 'AAAA-MM-DD', start?: 'HH:MM', end?: 'HH:MM', topic?, notes? }
 */

const PUBLISHED_EVENTS = [
    { id: 'psc-examen-2026-10-28', title: 'Examen de Previsión social complementaria', date: '2026-10-28', topic: 'act_pensiones' },
    { id: 'simulacion-examen-2026-11-25', title: 'Examen de Simulación y modelos actuariales', date: '2026-11-25', topic: 'ds_simulacion' },
    { id: 'zurich-reserving-2026-10-29', title: 'Reserving · Zurich Interview', date: '2026-10-29', topic: 'act_reserving' },
    { id: 'prevision-trabajo-2026-12-23', title: 'Trabajo de Previsión social', date: '2026-12-23', topic: 'act_pensiones' },
    { id: 'derecho-presentacion-2027-01-14', title: 'Presentación de Derecho del seguro', date: '2027-01-14', topic: 'act_derecho_seguro' },
    { id: 'contabilidad2-parcial-2027-01-15', title: 'Parcial de Contabilidad 2', date: '2027-01-15', topic: 'act_contabilidad2' },
    { id: 'derecho-examen-2027-01-26', title: 'Examen de Derecho del seguro', date: '2027-01-26', topic: 'act_derecho_seguro' },
    { id: 'prevision-examen-2027-01-29', title: 'Examen de Previsión social', date: '2027-01-29', topic: 'act_pensiones' },
    { id: 'renta-fija-examen-2027-02-02', title: 'Examen de Renta fija', date: '2027-02-02', topic: 'eco_renta_fija' },
    { id: 'contabilidad2-examen-2027-02-05', title: 'Examen de Contabilidad 2', date: '2027-02-05', topic: 'act_contabilidad2' },
    { id: 'simulacion-examen-2027-02-09', title: 'Examen de Simulación', date: '2027-02-09', topic: 'ds_simulacion' },
    { id: 'mate-no-vida-ii-examen-2027-02-12', title: 'Examen de Matemática No Vida II', date: '2027-02-12', topic: 'act_mat_estabilidad_solvencia' }
];
