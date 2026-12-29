/**
 * Gedanken Palast - Topología del atlas
 * Cinco cúmulos de conocimiento alrededor del Gran Atractor. Cada cúmulo se abre hacia fuera en subramas
 * (BRANCHES) y de cada subrama cuelgan sus temas, como las ramas de un árbol.
 * Las metodologías de knowledgeData.js se añaden a su cúmulo en main.js (ver METHOD_CLUSTER).
 *
 * tools/build_cosmos_glb.py lee la línea de cada cúmulo con una expresión regular:
 * mantén `id`, `name`, `hue`, `center` y `radius` en una sola línea y en este orden.
 */

// Vistos desde la cámara general forman una estrella: Data Science a la derecha, Economía arriba,
// Finanzas arriba a la izquierda, Ciencias Actuariales abajo a la izquierda y Matemáticas abajo a la derecha.
const CLUSTERS = [
    { id: 'act', name: 'Ciencias Actuariales', hue: '#f2b33d', center: [-135, -95, 165], radius: 90 },
    { id: 'ds', name: 'Data Science', hue: '#4cb3f0', center: [165, 35, -140], radius: 85 },
    { id: 'eco', name: 'Economía', hue: '#5cc98a', center: [-45, 165, -130], radius: 70 },
    { id: 'fin', name: 'Finanzas', hue: '#c08cf8', center: [-165, 115, 75], radius: 75 },
    { id: 'mat', name: 'Matemáticas y Probabilidad', hue: '#e6e6e6', center: [105, -175, 45], radius: 70 },
    { id: 'cul', name: 'Cultura', hue: '#f2785c', center: [190, -40, 60], radius: 70 }
];

// Lunas: temas que orbitan a otro tema en vez de al centro de su cúmulo
const TOPIC_PARENTS = {
    chain_ladder: 'act_reserving',
    ds_bayesiana: 'ds_estadistica',
    ds_tfm_hogar: 'ds_data_science'
};

// Ramas: cada cúmulo se abre hacia fuera en subramas, y de cada subrama cuelgan sus temas y metodologías.
// Cada tema de un cúmulo está en una sola subrama de ese cúmulo; una luna (TOPIC_PARENTS) va en la de su padre.
const BRANCHES = [
    { id: 'rama_vida', cluster: 'act', name: 'Vida y pensiones', topics: ['act_vida', 'act_biometria', 'act_pensiones', 'act_seguridad_social', 'lee_carter'] },
    { id: 'rama_no_vida', cluster: 'act', name: 'No Vida', topics: ['act_no_vida', 'act_mat_estabilidad_solvencia', 'act_franquicias', 'act_reserving', 'chain_ladder', 'tarificacion_poisson_gamma', 'lundberg'] },
    { id: 'rama_solvencia', cluster: 'act', name: 'Riesgo y solvencia', topics: ['act_gestion_riesgos', 'act_solvencia', 'act_riesgo_suscripcion', 'act_erm', 'act_matematicas_seguro'] },
    { id: 'rama_contabilidad', cluster: 'act', name: 'Contabilidad y normativa', topics: ['act_contabilidad', 'act_contabilidad2', 'act_ifrs17', 'act_derecho_seguro', 'act_deontologia'] },
    { id: 'rama_estadistica', cluster: 'ds', name: 'Estadística', topics: ['ds_estadistica', 'ds_bayesiana', 'ds_simulacion', 'mcmc_bayesian', 'bootstrap_resampling'] },
    { id: 'rama_ml', cluster: 'ds', name: 'Machine Learning', topics: ['ds_ml_supervisado', 'ds_ml_no_supervisado', 'ds_deep_learning', 'ds_data_mining', 'xgboost_tweedie', 'ds_guia_ml'] },
    { id: 'rama_aplicacion', cluster: 'ds', name: 'Aplicación', topics: ['ds_data_science', 'ds_tfm_hogar', 'ds_econometria'] },
    { id: 'rama_teoria_economica', cluster: 'eco', name: 'Teoría económica', topics: ['eco_micro', 'eco_macro', 'eco_teoria_juegos'] },
    { id: 'rama_empirica', cluster: 'eco', name: 'Economía empírica', topics: ['eco_econometria', 'eco_eval_impacto', 'eco_tfg'] },
    { id: 'rama_mercados', cluster: 'fin', name: 'Mercados y valoración', topics: ['eco_derivados', 'black_scholes', 'eco_cartera', 'kalman_filter'] },
    { id: 'rama_tipos', cluster: 'fin', name: 'Tipos de interés', topics: ['eco_mate_financiera', 'eco_renta_fija', 'vasicek', 'alm_redington'] },
    { id: 'rama_derecho_fiscal', cluster: 'fin', name: 'Derecho y fiscalidad', topics: ['eco_fiscalidad', 'eco_derecho_bancario'] },
    { id: 'rama_probabilidad', cluster: 'mat', name: 'Probabilidad', topics: ['mat_probabilidad', 'mat_procesos', 'calculo_ito', 'copulas'] },
    { id: 'rama_analisis', cluster: 'mat', name: 'Cálculo y álgebra', topics: ['mat_calculo', 'mat_algebra', 'mat_optimizacion', 'mat_dinamica'] }
];

// Categoría de knowledgeData.js -> cúmulo
const METHOD_CLUSTER = {
    'Actuarial': 'act',
    'Data Science': 'ds',
    'Finanzas': 'fin',
    'Transversal': 'mat'
};

const TOPICS = [
    // CIENCIAS ACTUARIALES
    {
        id: 'act_gestion_riesgos', cluster: 'act', name: 'Gestión de riesgos',
        desc: 'Identificación, medición y control de exposiciones financieras y biométricas: métricas de cola como el Valor en Riesgo (VaR) y el Expected Shortfall (TVaR), pruebas de estrés y escenarios extremos.',
        related: ['act_solvencia', 'eco_macro', 'mat_probabilidad']
    },
    {
        id: 'act_mat_estabilidad_solvencia', cluster: 'act', name: 'Matemática Actuarial de la Estabilidad y Solvencia de la Actividad Aseguradora (Matemática No Vida II)',
        desc: 'Teoría del riesgo para la solvencia: utilidad y reaseguro, modelo individual y colectivo del coste total, medidas coherentes (VaR y TVaR), valores extremos para riesgos catastróficos cópulas para la dependencia entre riesgos, FFT con generadores de escenarios y teoría de la ruina.',
        related: ['act_gestion_riesgos', 'act_solvencia', 'act_no_vida', 'mat_probabilidad'],
        knowledge: 'modelos_actuariales'
    },
    {
        id: 'act_solvencia', cluster: 'act', name: 'Solvencia II',
        desc: 'Régimen prudencial europeo para aseguradoras: Capital de Solvencia Obligatorio (SCR) por fórmula estándar o modelo interno, Pilar II (ORSA) y disciplina de mercado.',
        related: ['act_gestion_riesgos', 'act_ifrs17', 'act_vida', 'act_no_vida']
    },
    {
        id: 'act_ifrs17', cluster: 'act', name: 'IFRS 17',
        desc: 'Norma contable de contratos de seguro: pasivos valorados con flujos descontados insesgados (BEL), Ajuste por Riesgo (RA) y Margen de Servicio Contractual (CSM).',
        related: ['act_contabilidad', 'act_solvencia']
    },
    {
        id: 'act_contabilidad', cluster: 'act', name: 'Contabilidad',
        desc: 'Registro y presentación del balance y la cuenta técnica: devengo del margen de servicio, liberación de reservas técnicas y conciliación contable-actuarial.',
        related: ['act_ifrs17', 'act_contabilidad2'],
        knowledge: 'contabilidad_pgc'
    },
    {
        id: 'act_contabilidad2', cluster: 'act', name: 'Contabilidad 2: instrumentos financieros',
        desc: 'Instrumentos financieros bajo la NIIF 9: test SPPI y modelo de negocio, carteras y reclasificaciones, pasivos financieros, instrumentos combinados (compuestos e híbridos), baja de activos financieros, coberturas y deterioro por pérdida esperada con el modelo del Banco de España.',
        related: ['act_contabilidad', 'act_ifrs17', 'eco_renta_fija', 'eco_derivados'],
        knowledge: 'contabilidad2'
    },
    {
        id: 'act_vida', cluster: 'act', name: 'Seguros de Vida',
        desc: 'Riesgos biométricos: tablas de mortalidad dinámicas, riesgo de longevidad, rentas vitalicias, conmutación actuarial y proyecciones de supervivencia.',
        related: ['mat_probabilidad', 'act_solvencia', 'act_pensiones'],
        knowledge: 'mate_vida'
    },
    {
        id: 'act_no_vida', cluster: 'act', name: 'Seguros No Vida',
        desc: 'Tarificación y reservas en seguros generales: Poisson y binomial negativa para la frecuencia, colas pesadas para la severidad, credibilidad y triángulos IBNR.',
        related: ['eco_micro', 'act_solvencia', 'ds_estadistica', 'mat_procesos'],
        knowledge: 'mate_no_vida'
    },
    {
        id: 'act_reserving', cluster: 'act', name: 'Reserving',
        desc: 'Cálculo de las provisiones técnicas de siniestros: siniestros pendientes y ocurridos no declarados (IBNR) a partir de triángulos de desarrollo, con métodos deterministas (Chain Ladder, Bornhuetter-Ferguson) y estocásticos (Mack, bootstrap) para medir su incertidumbre.',
        related: ['act_no_vida', 'act_solvencia', 'act_ifrs17', 'chain_ladder']
    },
    {
        id: 'act_pensiones', cluster: 'act', name: 'Previsión social y pensiones',
        desc: 'Sistemas de previsión para la jubilación: ciclo de vida de ahorro y consumo, tasa de intercambio y de sustitución, inflación, reparto frente a capitalización y riesgo de longevidad.',
        related: ['act_vida', 'eco_macro', 'act_gestion_riesgos'],
        knowledge: 'prevision_pensiones'
    },

    {
        id: 'act_seguridad_social', cluster: 'act', name: 'Seguridad Social',
        desc: 'Economía y técnica del sistema público de protección: factores endógenos y exógenos, prestaciones a corto y largo plazo, riesgos profesionales, organización y gestión, y los retos del envejecimiento.',
        related: ['act_pensiones', 'eco_macro', 'act_vida'],
        knowledge: 'seguridad_social'
    },

    {
        id: 'act_biometria', cluster: 'act', name: 'Biometría y demografía',
        desc: 'Demografía y teoría de la supervivencia: crecimiento y estructura de la población, tasas y estandarización, tablas de mortalidad, proyecciones, grupos de varias cabezas, leyes de supervivencia y graduación.',
        related: ['act_vida', 'act_pensiones', 'mat_probabilidad', 'ds_estadistica', 'lee_carter'],
        knowledge: 'biometria'
    },
    {
        id: 'act_derecho_seguro', cluster: 'act', name: 'Derecho del seguro',
        desc: 'Ley de Contrato de Seguro, seguros de personas y de daños, responsabilidad civil y el sistema de supervisión y capital de Solvencia II con sus tres pilares, SCR y MCR.',
        related: ['act_solvencia', 'act_no_vida', 'act_vida', 'eco_derecho_bancario'],
        knowledge: 'derecho_seguro'
    },
    {
        id: 'act_erm', cluster: 'act', name: 'ERM y valor de la aseguradora',
        desc: 'Gestión integral de riesgos de una aseguradora de vida: valor intrínseco de mercado (MCEV), mejor estimación de las provisiones técnicas (BEL) e hipótesis de mortalidad, gastos y caída de cartera.',
        related: ['act_solvencia', 'act_vida', 'act_gestion_riesgos', 'act_ifrs17', 'act_derecho_seguro'],
        knowledge: 'erm_mcev'
    },
    {
        id: 'act_franquicias', cluster: 'act', name: 'Franquicias y garantía máxima',
        desc: 'Reparto del siniestro entre asegurado y compañía: prima con franquicia absoluta, garantía máxima, autoparticipación y mixtura de franquicias para siniestralidad exponencial y lognormal.',
        related: ['act_no_vida', 'ds_estadistica', 'eco_derivados'],
        knowledge: 'franquicias'
    },
    {
        id: 'act_riesgo_suscripcion', cluster: 'act', name: 'Riesgo de suscripción no vida (Solvencia II)',
        desc: 'Riesgos de prima, de reserva y catastrófico en la fórmula estándar: volumen, desviación típica combinada, factor lognormal al 99,5 % y catástrofes naturales y humanas.',
        related: ['act_solvencia', 'act_no_vida', 'act_reserving', 'act_erm'],
        knowledge: 'riesgo_suscripcion'
    },
    {
        id: 'act_deontologia', cluster: 'act', name: 'Código deontológico',
        desc: 'Código de conducta del Instituto de Actuarios Españoles: ámbito, objetivos y seis principios (integridad, competencia, imparcialidad, obediencia, iniciativa y comunicación).',
        related: ['act_gestion_riesgos', 'act_contabilidad'],
        knowledge: 'deontologia'
    },
    {
        id: 'act_matematicas_seguro', cluster: 'act', name: 'Las matemáticas del seguro, del crédito y de las burbujas',
        desc: 'De Lloyd\'s a la teoría de la ruina: prima con recargo, mutualización y ley de los grandes números, tablas de vida de Gompertz y rentas vitalicias, colas pesadas y reaseguro de exceso de pérdida, proceso de Cramér–Lundberg y por qué la correlación rompe la diversificación. Después, las mismas herramientas en el crédito (Merton, Z de Altman, probabilidad de impago, cópula gaussiana y 2008) y en las burbujas (Gordon, burbuja racional, Kirman, BSADF, espirales de ventas), con una línea del tiempo común.',
        related: ['act_no_vida', 'act_biometria', 'act_mat_estabilidad_solvencia', 'act_solvencia', 'lundberg', 'mat_probabilidad'],
        knowledge: 'matematicas_seguro'
    },

    // DATA SCIENCE
    {
        id: 'ds_data_science', cluster: 'ds', name: 'Data Science',
        desc: 'Ciclo de vida de la ciencia de datos actuarial (curso de Fei Huang, UNSW): planteamiento del problema, visualización, manipulación y limpieza de datos, GLM de frecuencia, severidad y Tweedie, regularización, árboles y bosques, boosting, redes neuronales, evaluación de modelos, comunicación y ética.',
        related: ['ds_estadistica', 'ds_simulacion', 'ds_ml_supervisado', 'ds_ml_no_supervisado', 'ds_deep_learning', 'ds_data_mining', 'act_no_vida'],
        knowledge: 'data_science'
    },
    {
        id: 'ds_guia_ml', cluster: 'ds', name: 'Guía de Machine Learning',
        desc: 'Guía en construcción con ejemplos visuales: flujo de un proyecto, base matemática, fuentes de datos, SQL, entrenamiento y matriz de confusión.',
        related: ['ds_data_science', 'ds_ml_supervisado', 'ds_estadistica'],
        knowledge: 'guia_ml'
    },
    {
        id: 'ds_tfm_hogar', cluster: 'ds', name: 'TFM: pricing de Hogar (GLM y XGBoost)',
        desc: 'Trabajo de fin de máster: prima pura de Hogar con GLM de frecuencia y severidad y XGBoost, sin y con variables de contexto por código postal. Bitácora del preprocesamiento: variables, nulos y transformaciones paso a paso en R.',
        related: ['ds_data_science', 'act_no_vida', 'ds_ml_supervisado'],
        knowledge: 'tfm_hogar'
    },
    {
        id: 'ds_estadistica', cluster: 'ds', name: 'Estadística',
        desc: 'Fundamento del análisis empírico: estimación puntual, intervalos de confianza, contrastes de hipótesis y teoría asintótica para inferir la población a partir de muestras.',
        related: ['mat_probabilidad', 'ds_econometria', 'ds_ml_supervisado', 'ds_bayesiana'],
        knowledge: 'estadistica_basica'
    },
    {
        id: 'ds_bayesiana', cluster: 'ds', name: 'Estadística bayesiana',
        desc: 'Inferencia con a priori, verosimilitud y posterior: conjugación Beta–Binomial, regresión logística de Berkeley, MCMC (Metropolis–Hastings, Gibbs, HMC/NUTS), JAGS, Stan y PyMC; incluye datos incompletos con el algoritmo EM y datos longitudinales con modelos mixtos.',
        related: ['ds_estadistica', 'ds_simulacion', 'mat_probabilidad', 'eco_econometria', 'ds_ml_supervisado'],
        knowledge: 'bayesiana'
    },
    {
        id: 'ds_simulacion', cluster: 'ds', name: 'Simulación y modelos de regresión',
        desc: 'Generación de variables aleatorias (inversión, aceptación-rechazo, Box-Müller, Marsaglia), dependencia con Cholesky y NORTA, Monte Carlo y VaR; regresión lineal, validación cruzada y regularización Ridge, LASSO y Elastic Net.',
        related: ['ds_estadistica', 'mat_probabilidad', 'ds_ml_supervisado', 'act_gestion_riesgos', 'eco_econometria'],
        knowledge: 'simulacion'
    },
    {
        id: 'ds_econometria', cluster: 'ds', name: 'Econometría aplicada',
        desc: 'Modelos econométricos en ciencia de datos: MCO y MCG, endogeneidad, series temporales, modelos autorregresivos y evaluación de causalidad.',
        related: ['eco_econometria', 'ds_estadistica', 'ds_ml_supervisado'],
        knowledge: 'econometria_ii'
    },
    {
        id: 'ds_ml_supervisado', cluster: 'ds', name: 'Machine Learning supervisado',
        desc: 'Algoritmos entrenados con datos etiquetados: modelos lineales generalizados (GLM), árboles de decisión, Random Forest, XGBoost y SVM.',
        related: ['mat_algebra', 'mat_optimizacion', 'ds_ml_no_supervisado', 'ds_deep_learning']
    },
    {
        id: 'ds_ml_no_supervisado', cluster: 'ds', name: 'Machine Learning no supervisado',
        desc: 'Patrones latentes en datos sin etiquetar: clustering (K-means, jerárquico, DBSCAN) y reducción de dimensionalidad (PCA, t-SNE, UMAP).',
        related: ['mat_algebra', 'ds_data_mining', 'ds_ml_supervisado']
    },
    {
        id: 'ds_deep_learning', cluster: 'ds', name: 'Deep Learning',
        desc: 'Redes neuronales profundas: perceptrón multicapa, redes convolucionales, recurrentes (LSTM) y arquitecturas Transformer.',
        related: ['mat_calculo', 'mat_optimizacion', 'ds_ml_supervisado']
    },
    {
        id: 'ds_data_mining', cluster: 'ds', name: 'Data Mining',
        desc: 'Extracción automática de información y reglas de asociación en grandes almacenes de datos estructurados y no estructurados.',
        related: ['ds_ml_no_supervisado', 'ds_estadistica']
    },

    // ECONOMÍA
    {
        id: 'eco_macro', cluster: 'eco', name: 'Macroeconomía',
        desc: 'Comportamiento agregado de la economía: PIB, inflación, curva de tipos, política monetaria, ciclos y modelos de equilibrio dinámico estocástico (DSGE).',
        related: ['eco_micro', 'eco_econometria', 'act_gestion_riesgos', 'eco_mate_financiera'],
        knowledge: 'politica_fiscal'
    },
    {
        id: 'eco_micro', cluster: 'eco', name: 'Microeconomía',
        desc: 'Decisiones de consumidores y empresas: maximización de la utilidad con restricciones, producción, precios, estructuras de mercado y teoría de juegos.',
        related: ['mat_optimizacion', 'eco_macro', 'act_no_vida', 'eco_teoria_juegos'],
        knowledge: 'coase'
    },
    {
        id: 'eco_econometria', cluster: 'eco', name: 'Econometría',
        desc: 'Contraste empírico de teorías económicas con datos observacionales y de panel; enlaza directamente con los métodos de Data Science.',
        related: ['ds_econometria', 'eco_macro', 'ds_estadistica']
    },

    {
        id: 'eco_teoria_juegos', cluster: 'eco', name: 'Teoría de juegos',
        desc: 'Decisiones interdependientes: formas extensiva y estratégica, dominancia, equilibrio de Nash en estrategias puras y mixtas, inducción hacia atrás, conocimiento común y juegos cooperativos.',
        related: ['eco_micro', 'mat_optimizacion', 'mat_probabilidad', 'act_gestion_riesgos'],
        knowledge: 'teoria_juegos'
    },

    {
        id: 'eco_tfg', cluster: 'eco', name: 'TFG: brecha de renta del hogar',
        desc: 'Trabajo de Fin de Grado sobre el impacto del sexo del cabeza de familia en la renta del hogar en España con la EFF: mínimos cuadrados ponderados, regresión cuantílica por decil y rentas financieras.',
        related: ['eco_econometria', 'ds_econometria', 'ds_estadistica', 'eco_micro', 'eco_macro'],
        knowledge: 'tfg_brecha'
    },
    {
        id: 'eco_eval_impacto', cluster: 'eco', name: 'Evaluación de impacto',
        desc: 'Inferencia causal de políticas y programas: resultados potenciales y contrafactual, aleatorización, regresión en discontinuidad, diferencias en diferencias, emparejamiento y variables instrumentales.',
        related: ['eco_econometria', 'ds_econometria', 'eco_tfg', 'ds_estadistica', 'eco_macro'],
        knowledge: 'evaluacion_impacto'
    },

    // FINANZAS (sus ids conservan el prefijo eco_ de cuando eran un solo cúmulo)
    {
        id: 'eco_mate_financiera', cluster: 'fin', name: 'Matemáticas financieras',
        desc: 'Capitalización simple y compuesta, equivalencia financiera, reserva matemática de una operación y fundamentos de la valoración de bonos y de la estructura temporal de tipos.',
        related: ['eco_renta_fija', 'eco_macro', 'act_vida', 'mat_calculo'],
        knowledge: 'mate_financiera'
    },
    {
        id: 'eco_renta_fija', cluster: 'fin', name: 'Renta fija',
        desc: 'Valoración de bonos, estructura temporal de los tipos de interés (contado, forward, Nelson-Siegel), duración, convexidad e inmunización de carteras.',
        related: ['eco_derivados', 'vasicek', 'alm_redington', 'eco_macro', 'act_gestion_riesgos'],
        knowledge: 'renta_fija'
    },
    {
        id: 'eco_derivados', cluster: 'fin', name: 'Derivados financieros',
        desc: 'Forwards, futuros y opciones: valoración por no arbitraje, movimiento browniano geométrico y lema de Itô, Black-Scholes-Merton, árbol binomial y letras griegas para cubrir posiciones.',
        related: ['black_scholes', 'calculo_ito', 'eco_renta_fija', 'mat_probabilidad', 'mat_calculo'],
        knowledge: 'derivados'
    },
    {
        id: 'eco_cartera', cluster: 'fin', name: 'Gestión de carteras',
        desc: 'Media-varianza de Markowitz, CAPM, APT y modelos de factores (Fama-French) y Black-Litterman para combinar el equilibrio de mercado con opiniones de expertos.',
        related: ['mat_optimizacion', 'mat_algebra', 'eco_renta_fija', 'act_gestion_riesgos', 'eco_micro'],
        knowledge: 'carteras'
    },
    {
        id: 'eco_fiscalidad', cluster: 'fin', name: 'Fiscalidad financiera',
        desc: 'Tributación de las operaciones y productos financieros en el IRPF y el Impuesto sobre Sociedades: cuentas, deuda, acciones, seguros, fondos, planes de pensiones, FATCA/CRS e IVA.',
        related: ['act_pensiones', 'act_vida', 'act_contabilidad', 'eco_renta_fija'],
        knowledge: 'fiscalidad'
    },
    {
        id: 'eco_derecho_bancario', cluster: 'fin', name: 'Derecho bancario',
        desc: 'Derecho del mercado financiero: crisis de 2008 y respuesta regulatoria, Unión Bancaria (supervisión, resolución y garantía de depósitos), contratación bancaria, crédito documentario y titulización.',
        related: ['act_solvencia', 'act_derecho_seguro', 'eco_macro', 'act_gestion_riesgos', 'eco_fiscalidad'],
        knowledge: 'derecho_bancario'
    },

    // MATEMÁTICAS Y PROBABILIDAD
    {
        id: 'mat_probabilidad', cluster: 'mat', name: 'Probabilidad',
        desc: 'El azar formalizado con teoría de la medida: espacios de probabilidad, variables aleatorias, esperanza condicional, martingalas, ley de los grandes números y teorema central del límite.',
        related: ['ds_estadistica', 'act_vida', 'act_gestion_riesgos']
    },
    {
        id: 'mat_algebra', cluster: 'mat', name: 'Álgebra lineal',
        desc: 'Espacios vectoriales y transformaciones lineales: cálculo matricial, descomposiciones ortogonales, autovalores, SVD y tensores.',
        related: ['ds_ml_supervisado', 'ds_ml_no_supervisado', 'mat_optimizacion']
    },
    {
        id: 'mat_calculo', cluster: 'mat', name: 'Cálculo',
        desc: 'Cálculo diferencial e integral multivariable, cálculo vectorial y ecuaciones diferenciales ordinarias y parciales.',
        related: ['mat_optimizacion', 'mat_probabilidad', 'ds_deep_learning']
    },
    {
        id: 'mat_procesos', cluster: 'mat', name: 'Procesos estocásticos',
        desc: 'Cadenas de Markov en tiempo discreto y continuo, procesos de nacimiento y muerte y procesos de Poisson, con aplicaciones al seguro bonificado, la ruina y la siniestralidad.',
        related: ['mat_probabilidad', 'act_no_vida', 'ds_simulacion', 'act_gestion_riesgos', 'calculo_ito'],
        knowledge: 'procesos_estocasticos'
    },
    {
        id: 'mat_dinamica', cluster: 'mat', name: 'Dinámica económica',
        desc: 'Evolución en el tiempo de las magnitudes económicas: ecuaciones en diferencias y diferenciales, equilibrio y estabilidad, diagramas de fase y ecuaciones lineales de coeficientes constantes.',
        related: ['mat_calculo', 'eco_macro', 'mat_procesos', 'mat_optimizacion'],
        knowledge: 'dinamica_economica'
    },
    {
        id: 'mat_optimizacion', cluster: 'mat', name: 'Optimización',
        desc: 'Programación lineal, cuadrática y convexa, condiciones de Karush-Kuhn-Tucker, descenso de gradiente y multiplicadores de Lagrange.',
        related: ['mat_calculo', 'ds_ml_supervisado', 'eco_micro']
    }
];
