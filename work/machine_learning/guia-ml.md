# Guía de Machine Learning

Documento vivo del grupo de Data Science. Se construye publicación a publicación a partir de la cuenta de Instagram [@datogami](https://www.instagram.com/datogami/) (59 publicaciones), de la más antigua a la más reciente. Destino: el grupo de Data Science de Gedankenpalast, con ejemplos visuales.

## Cómo se usa este documento

- **Estructura fija, contenido que crece.** Las secciones 1 a 10 siguen el flujo de trabajo de un proyecto de ML. Cada concepto nuevo se coloca en la fase donde se usa.
- **Cada dato lleva su origen.** Etiqueta `[P01]` = publicación nº 1 (la más antigua). La tabla de la sección 12 indica qué es cada una.
- **Origen del contenido.**
  - Sin marca: dicho en la publicación.
  - `✚ Nuestro`: añadido por nosotros, no aparece en la publicación.
  - `⚠ Verificar`: dato que hay que comprobar antes de publicar la guía.
- **Si un concepto no encaja en ninguna fase**, se crea la fase nueva en esta lista y se anota el cambio en la sección 13.
- **Una publicación puede tocar varias fases.** Se reparte su contenido y se cita en cada una.

---

## 0. Base matemática

Las matemáticas que hay detrás del ML, con dónde se aplica cada área. [P02]

| Área | Conceptos clave | Aplicaciones que cita | Fase de la guía |
|---|---|---|---|
| Álgebra lineal | Vectores, matrices, valores y vectores propios | Imágenes, lenguaje natural, PCA, optimización | 4, 6 |
| Cálculo | Derivadas, integrales, derivadas parciales, cálculo multivariable | Descenso de gradiente, retropropagación, minimizar funciones de costo | 6 |
| Optimización | Función de costo, función objetivo, restricciones, multiplicadores de Lagrange | Encontrar los parámetros óptimos, teoría de juegos | 6, 9 |
| Probabilidad y estadística | Axiomas, teorema de Bayes, esperanza, varianza, desviación estándar | Naive Bayes, mezclas gaussianas, pruebas A/B, intervalos de confianza | 6, 7 |
| Teoría de grafos e información | Grafos, árboles, centralidad, entropía, ganancia de información | Redes sociales, PageRank, flujo en redes, árboles de decisión, clustering, selección de características | 4, 6 |
| Ecuaciones diferenciales | Ordinarias y parciales | Modelar cambios en sistemas (lenguaje natural, recomendación) | Complementaria |

- En el post la quinta área aparece como "Teoría de gráficos". Es una traducción errónea de *graph theory*: el término correcto es **grafos**.
- ✚ Nuestro: para empezar bastan álgebra lineal, cálculo y probabilidad y estadística. Las ecuaciones diferenciales no hacen falta para el ML clásico.
- ⚠ Verificar: los ejemplos de aplicación de las ecuaciones diferenciales que da el post.

---

## 1. Fundamentos: qué es un modelo predictivo

- Un modelo predictivo se construye sobre datos de calidad; sin ellos, el resto del proceso no se sostiene. [P01]
- ✚ Nuestro: definir aquí con palabras propias qué es aprendizaje supervisado frente a no supervisado, y qué es "entrenar".
- *Pendiente de otras publicaciones.*

## 2. Datos: fuentes y APIs

Fuentes que recomienda la cuenta para conseguir datos fiables [P01]:

| Fuente | Para qué sirve |
|---|---|
| UCI Machine Learning Repository | Datasets clásicos para ML |
| Kaggle | Variedad de datasets |
| OpenWeather | Datos del tiempo |
| OpenStreetMap | Datos geoespaciales y de carreteras |
| World Bank | Indicadores macroeconómicos |
| Organización Mundial de la Salud | Estadísticas sanitarias globales |

- Recomendación general: usar fuentes confiables y APIs que den la información adecuada. [P01]
- ⚠ Verificar: que cada fuente siga activa y sus condiciones de uso/licencia.

## 3. Preparación y exploración de datos (limpieza y EDA)

- El post dice "conseguir y preparar tus datos", pero no desarrolla cómo. [P01]

### SQL: preparar los datos antes de modelar [P04]

Los datos no llegan listos para analizar. Antes de cualquier modelo o dashboard hay que **filtrar, agrupar, unir tablas, controlar la granularidad y entender las métricas**, casi siempre en SQL.

SQL no es solo `SELECT *`: sirve para definir fuentes de verdad, construir métricas consistentes, reducir errores aguas abajo, escalar el análisis sin mover datos y simplificar lo que viene después.

Según el post, la diferencia entre un perfil junior y uno senior está en cómo accede a los datos, qué preguntas sabe formular y qué transformaciones hace antes de analizar.

#### ✚ Nuestro: ejemplo visual (unir, agrupar y vigilar la granularidad)

`polizas` (una fila por póliza)

| id | ramo |
|---|---|
| 1 | Hogar |
| 2 | Hogar |
| 3 | Auto |

`siniestros` (una fila por siniestro)

| id | poliza_id | importe |
|---|---|---|
| 10 | 1 | 500 |
| 11 | 1 | 300 |
| 12 | 3 | 900 |

Al unirlas (`LEFT JOIN`) cambia la granularidad: la póliza 1 aparece dos veces.

| póliza | ramo | siniestro | importe |
|---|---|---|---|
| **1** | Hogar | 10 | 500 |
| **1** | Hogar | 11 | 300 |
| 2 | Hogar | (ninguno) | (vacío) |
| 3 | Auto | 12 | 900 |

```sql
SELECT p.ramo,
       COUNT(DISTINCT p.id)        AS polizas,
       COUNT(s.id)                 AS siniestros,
       COALESCE(SUM(s.importe), 0) AS coste
FROM polizas p
LEFT JOIN siniestros s ON s.poliza_id = p.id
GROUP BY p.ramo;
```

| ramo | pólizas | siniestros | coste |
|---|---|---|---|
| Hogar | 2 | 2 | 800 |
| Auto | 1 | 1 | 900 |

⚠ La trampa: con `COUNT(p.id)` en lugar de `COUNT(DISTINCT p.id)`, Hogar saldría con **3** pólizas en vez de 2.
- ✚ Nuestro (hueco): limpieza, valores nulos, outliers y análisis exploratorio.
- *Pendiente de otras publicaciones.*

## 4. Ingeniería de características

- Se menciona solo de pasada: "ajusta las características" dentro de la iteración. [P01]
- Técnicas relacionadas: **PCA** (usa álgebra lineal) y **selección de características** (usa teoría de la información). Solo se nombran. [P02]
- ✚ Nuestro (hueco): qué es una característica y cómo crearlas y seleccionarlas.
- *Pendiente de otras publicaciones.*

## 5. División de datos y validación

- Dividir los datos en **entrenamiento, validación y prueba** para obtener resultados confiables. [P01]
  - El caption del post solo nombra entrenamiento y prueba; la diapositiva añade la validación. [P01]
- ✚ Nuestro (hueco): para qué sirve cada conjunto, validación cruzada y fuga de datos (*data leakage*).

## 6. Modelado: elegir y entrenar

Pasos que propone la cuenta [P01]:

1. Empezar con un **modelo base simple**.
2. Dividir los datos en entrenamiento, validación y prueba.
3. Entrenar el modelo y evaluarlo con **métricas simples**.
4. **Iterar**: ajustar las características o probar modelos diferentes.

- Seleccionar el algoritmo correcto es fundamental. [P01]
- Entrenar es encontrar los parámetros óptimos, normalmente minimizando una función de costo (por ejemplo, con descenso de gradiente; en redes neuronales, con retropropagación). [P02]
- Algoritmos nombrados: Naive Bayes, mezclas gaussianas, árboles de decisión, clustering. [P02]
- Nota: en la diapositiva original el tercer paso aparece numerado "5". Es un error de la imagen; el orden correcto es 1-2-3-4.
- *Algoritmos concretos (vistos como títulos en el perfil, aún sin extraer): XGBoost, K-Means.*

## 7. Evaluación y métricas

- Evaluar con "métricas simples". [P01]
- Herramientas estadísticas para comparar resultados: **pruebas A/B** e **intervalos de confianza**. [P02]

### Clasificación: matriz de confusión [P03]

Muestra dónde falla un clasificador y por qué; es la base para interpretar precisión y *recall*.

Ejemplo del post:

| | Real: positivo | Real: negativo |
|---|---|---|
| **Predicho: positivo** | VP = 70 | FP = 30 (error tipo I) |
| **Predicho: negativo** | FN = 20 (error tipo II) | VN = 180 |

- **Verdadero positivo (VP):** positivo clasificado como positivo.
- **Falso positivo (FP):** negativo clasificado como positivo.
- **Falso negativo (FN):** positivo clasificado como negativo.
- **Verdadero negativo (VN):** negativo clasificado como negativo.
- ⚠ **Error en la imagen original:** rotula FP como "Type 2 Error" y FN como "Type 1 Error". Están intercambiados; la tabla de arriba está corregida.

✚ Nuestro: métricas calculadas con el ejemplo (300 casos):

| Métrica | Fórmula | Resultado |
|---|---|---|
| Exactitud (*accuracy*) | (VP + VN) / total | 250 / 300 = 83,3 % |
| Precisión | VP / (VP + FP) | 70 / 100 = 70,0 % |
| *Recall* (sensibilidad) | VP / (VP + FN) | 70 / 90 = 77,8 % |
| Especificidad | VN / (VN + FP) | 180 / 210 = 85,7 % |
| F1 | 2·VP / (2·VP + FP + FN) | 140 / 190 = 73,7 % |

- ✚ Nuestro (hueco): métricas de regresión y de clustering; cuándo priorizar precisión o *recall*.

## 8. Sobreajuste y generalización

- Sin contenido todavía.
- *Pendiente: en el perfil hay una publicación que pregunta si el modelo "memoriza o aprende".*

## 9. Iteración y mejora

- Iterar es el último paso del flujo: ajustar características o probar otros modelos. [P01]
- Aprender de las mejores prácticas y de casos de éxito para optimizar las predicciones. [P01]
- *Pendiente de otras publicaciones.*

## 10. Herramientas

### Bibliotecas de modelado y ML [P01]

| Biblioteca | Nota |
|---|---|
| scikit-learn | |
| PyTorch | |
| TensorFlow | |
| Statsmodels | |

- ✚ Nuestro (hueco): cuándo usar cada una (por ejemplo, scikit-learn para ML clásico frente a PyTorch o TensorFlow para aprendizaje profundo).

### Aprender, visualizar y hacer seguimiento [P01]

| Herramienta | Uso |
|---|---|
| Papers de Hugging Face | Revisar qué funciona en la práctica |
| Streamlit | Crear un dashboard propio para visualizar los modelos |
| MLflow | Seguimiento de experimentos para entender mejor el modelo |

---

## 11. Flujo completo de un vistazo

Esquema provisional que iremos refinando:

```mermaid
flowchart TD
    A[Datos: fuentes y APIs] --> B[Preparación: SQL y EDA]
    B --> C[Características]
    C --> D[División train / validación / prueba]
    D --> E[Modelo base]
    E --> F[Entrenar y evaluar]
    F -->|iterar| C
    F --> G[Seguimiento con MLflow y visualización con Streamlit]
```

*(Basado en [P01] y [P04]; EDA y características siguen sin desarrollar.)*

## 12. Registro de publicaciones procesadas

El orden es del más antiguo al más reciente. La cuenta tiene ahora 60 publicaciones (eran 53 al empezar); no queda ninguna por procesar. Los 76 reels se revisaron el 2-ene-2027 solo por su texto (hasta 600 caracteres cada uno); no se han visto los vídeos. El contenido de P05–P10 está en Fundacion/guias/machine_learning.html.

| Nº | Fecha | Enlace | Título | Fases que toca | Estado |
|---|---|---|---|---|---|
| P01 | 19-ene | [DTsb1rZDR_p](https://www.instagram.com/datogami/p/DTsb1rZDR_p/) | Los pilares para construir modelos predictivos (carrusel, 6 diapositivas) | 1, 2, 4, 5, 6, 7, 9, 10 | ✅ Extraída |
| P02 | 23-ene | [DT2toKjDfdA](https://www.instagram.com/datogami/p/DT2toKjDfdA/) | Matemáticas necesarias para el Machine Learning (carrusel, 8 diapositivas) | 0, 4, 6, 7 | ✅ Extraída |
| P03 | 27-ene | [DUBFIGUDXjr](https://www.instagram.com/datogami/p/DUBFIGUDXjr/) | Breve introducción a la matriz de confusión (carrusel, 2 diapositivas) | 7 | ✅ Extraída |
| P04 | 1-feb | [DUN9b4ZjemA](https://www.instagram.com/datogami/p/DUN9b4ZjemA/) | SQL es una necesidad si trabajas con datos (carrusel, 5 diapositivas) | 3, 11 | ✅ Extraída |
| P05 | 12-feb | [DUqJgGSDd7g](https://www.instagram.com/datogami/p/DUqJgGSDd7g/) | Bibliotecas necesarias para ML | 10 | ✅ Extraída |
| P06 | 23-feb | [DVGzSp9jfcQ](https://www.instagram.com/datogami/p/DVGzSp9jfcQ/) | Análisis de datos para las finanzas | Aplicaciones | ✅ Extraída |
| P07 | 4-mar | [DVd3B4SDT2S](https://www.instagram.com/datogami/p/DVd3B4SDT2S/) | Sesgo del superviviente | Sesgos | ✅ Extraída |
| P08 | 8-mar | [DVomAS4jd2y](https://www.instagram.com/datogami/p/DVomAS4jd2y/) | Aprende a leer las velas | Finanzas | ✅ Extraída |
| P09 | 17-mar | [DV_jIZbjSRM](https://www.instagram.com/datogami/p/DV_jIZbjSRM/) | Cuánto cobra un científico de datos (⚠ sin fuente) | Carrera | ✅ Extraída |
| P10 | 22-mar | [DWMK9XXjT9m](https://www.instagram.com/datogami/p/DWMK9XXjT9m/) | Cómo usar Claude en análisis de datos | Asistentes de IA | ✅ Extraída |
| P11 | 26-mar | [DWW8D1dDd85](https://www.instagram.com/datogami/p/DWW8D1dDd85/) | Cómo clasificar un sistema de ML | ver web | ✅ Diapositivas revisadas |
| P12 | 31-mar | [DWjCT4djWql](https://www.instagram.com/datogami/p/DWjCT4djWql/) | Overfitting y underfitting | ver web | ✅ Diapositivas revisadas |
| P13 | 5-abr | [DWvu1RQDXug](https://www.instagram.com/datogami/p/DWvu1RQDXug/) | Cleanlab y etiquetas erróneas | ver web | ✅ Diapositivas revisadas |
| P14 | 9-abr | [DW6DBUUjXm_](https://www.instagram.com/datogami/p/DW6DBUUjXm_/) | Data drift | ver web | ✅ Diapositivas revisadas |
| P15 | 16-abr | [DXM1pKnDRxO](https://www.instagram.com/datogami/p/DXM1pKnDRxO/) | RAG | ver web | ✅ Diapositivas revisadas |
| P16 | 19-abr | [DXUoZaAjWGY](https://www.instagram.com/datogami/p/DXUoZaAjWGY/) | Estructura de un prompt | ver web | ✅ Diapositivas revisadas |
| P17 | 24-abr | [DXhIi6EjfGt](https://www.instagram.com/datogami/p/DXhIi6EjfGt/) | Detección de fraude | ver web | ✅ Diapositivas revisadas |
| P18 | 27-abr | [DXpWncVjfSy](https://www.instagram.com/datogami/p/DXpWncVjfSy/) | Recomendación en Netflix | ver web | ✅ Diapositivas revisadas |
| P19 | 2-may | [DX1Lej3DWw5](https://www.instagram.com/datogami/p/DX1Lej3DWw5/) | Redes neuronales y bolsa | ver web | ✅ Diapositivas revisadas |
| P20 | 6-may | [DYATrfbjVQy](https://www.instagram.com/datogami/p/DYATrfbjVQy/) | Embeddings | ver web | ✅ Diapositivas revisadas |
| P21 | 10-may | [DYKZMvXDW6X](https://www.instagram.com/datogami/p/DYKZMvXDW6X/) | Backpropagation | ver web | ✅ Diapositivas revisadas |
| P22 | 13-may | [DYSb1EKiFnj](https://www.instagram.com/datogami/p/DYSb1EKiFnj/) | Predecir el Mundial (⚠ dice 23 Mundiales; antes de 2026 eran 22) | ver web | ✅ Diapositivas revisadas |
| P23 | 17-may | [DYc7oO1jZ-L](https://www.instagram.com/datogami/p/DYc7oO1jZ-L/) | TikTok | ver web | ✅ Diapositivas revisadas |
| P24 | 22-may | [DYpTQRxDRe3](https://www.instagram.com/datogami/p/DYpTQRxDRe3/) | MLflow Model Registry | ver web | ✅ Diapositivas revisadas |
| P25 | 4-jun | [DZKWVcCDZwd](https://www.instagram.com/datogami/p/DZKWVcCDZwd/) | Neymar y el Mundial (anécdota, no incluida) | ver web | ➖ Excluida |
| P26 | 9-jun | [DZXsJzQDRoX](https://www.instagram.com/datogami/p/DZXsJzQDRoX/) | Dropout | ver web | ✅ Diapositivas revisadas |
| P27 | 13-jun | [DZicjTNjaPH](https://www.instagram.com/datogami/p/DZicjTNjaPH/) | Noticia sobre Claude Fable 5 (no incluida) | ver web | ➖ Excluida |
| P28 | 18-jun | [DZu3ZKSDVK5](https://www.instagram.com/datogami/p/DZu3ZKSDVK5/) | Regularización | ver web | ✅ Diapositivas revisadas |
| P29 | 23-jun | [DZ8cN3uDYQh](https://www.instagram.com/datogami/p/DZ8cN3uDYQh/) | Precio de vivienda | ver web | ✅ Diapositivas revisadas |
| P30 | 27-jun | [DaF-aNDjXi1](https://www.instagram.com/datogami/p/DaF-aNDjXi1/) | Ruleta y valor esperado | ver web | ✅ Diapositivas revisadas |
| P31 | 3-jul | [DaV3ofbCAlV](https://www.instagram.com/datogami/p/DaV3ofbCAlV/) | Ciclos de Bitcoin (especulativo, no incluido) | ver web | ➖ Excluida |
| P32 | 7-jul | [Daft5KbDQ3i](https://www.instagram.com/datogami/p/Daft5KbDQ3i/) | Librerías de fine-tuning | ver web | ✅ Diapositivas revisadas |
| P33 | 11-jul | [Daqan1xjVkx](https://www.instagram.com/datogami/p/Daqan1xjVkx/) | Haaland (anécdota, no incluida) | ver web | ➖ Excluida |
| P34 | 15-jul | [Da1PZ-dDQkr](https://www.instagram.com/datogami/p/Da1PZ-dDQkr/) | Paseo aleatorio | ver web | ✅ Diapositivas revisadas |
| P35 | 19-jul | [Da-r4riDXu_](https://www.instagram.com/datogami/p/Da-r4riDXu_/) | Shazam | ver web | ✅ Diapositivas revisadas |
| P36 | 23-jul | [DbJnWmUlYzG](https://www.instagram.com/datogami/p/DbJnWmUlYzG/) | Notación Big O | ver web | ✅ Diapositivas revisadas |
| P37 | 28-jul | [DbWGkxyFaby](https://www.instagram.com/datogami/p/DbWGkxyFaby/) | Cuantización (⚠ las cifras de tamaño no cuadran) | ver web | ✅ Diapositivas revisadas |
| P38 | 1-ago | [DbgRUwSFU1L](https://www.instagram.com/datogami/p/DbgRUwSFU1L/) | Teorema de Bayes | ver web | ✅ Diapositivas revisadas |
| P39 | 6-ago | [DbsnoHhDf-U](https://www.instagram.com/datogami/p/DbsnoHhDf-U/) | Divergencia KL | ver web | ✅ Diapositivas revisadas |
| P40 | 11-ago | [Db5QaubjcT8](https://www.instagram.com/datogami/p/Db5QaubjcT8/) | SQL o Python | ver web | ✅ Diapositivas revisadas |
| P41 | 15-ago | [DcDgZqYjS2m](https://www.instagram.com/datogami/p/DcDgZqYjS2m/) | APIs | ver web | ✅ Diapositivas revisadas |
| P42 | 18-ago | [DcMAtzojT_e](https://www.instagram.com/datogami/p/DcMAtzojT_e/) | Análisis de supervivencia | ver web | ✅ Diapositivas revisadas |
| P43 | 22-ago | [DcWi96UDUD1](https://www.instagram.com/datogami/p/DcWi96UDUD1/) | Predicción meteorológica | ver web | ✅ Diapositivas revisadas |
| P44 | 29-ago | [DcoRAnJjRJp](https://www.instagram.com/datogami/p/DcoRAnJjRJp/) | Fine-tuning | ver web | ✅ Diapositivas revisadas |
| P45 | 4-sep | [Dc5Qnb0jY8D](https://www.instagram.com/datogami/p/Dc5Qnb0jY8D/) | Cuándo falla la media | ver web | ✅ Diapositivas revisadas |
| P46 | 11-sep | [DdJ19GVjbhw](https://www.instagram.com/datogami/p/DdJ19GVjbhw/) | Monte Carlo | ver web | ✅ Diapositivas revisadas |
| P47 | 17-sep | [DdaET8kCPcc](https://www.instagram.com/datogami/p/DdaET8kCPcc/) | LLM frente a agente | ver web | ✅ Diapositivas revisadas |
| P48 | 25-sep | [DdtOEHNje5q](https://www.instagram.com/datogami/p/DdtOEHNje5q/) | Noticia sobre Jev (no incluida) | ver web | ➖ Excluida |
| P49 | 2-oct | [Dd_pc5RDVHW](https://www.instagram.com/datogami/p/Dd_pc5RDVHW/) | Noticia sobre Suncatcher (no incluida) | ver web | ➖ Excluida |
| P50 | 20-oct | [DetopZRDf7m](https://www.instagram.com/datogami/p/DetopZRDf7m/) | Colapso de modelo | ver web | ✅ Diapositivas revisadas |
| P51 | 26-oct | [De74Eq1DRa6](https://www.instagram.com/datogami/p/De74Eq1DRa6/) | Overfitting | ver web | ✅ Diapositivas revisadas |
| P52 | 30-oct | [DfIQNbLjbl3](https://www.instagram.com/datogami/p/DfIQNbLjbl3/) | K-means | ver web | ✅ Diapositivas revisadas |
| P53 | 5-nov | [DfXDpVtjXLK](https://www.instagram.com/datogami/p/DfXDpVtjXLK/) | XGBoost | ver web | ✅ Diapositivas revisadas |
| P54 | 10-nov | [Dfk-fccDWKZ](https://www.instagram.com/datogami/p/Dfk-fccDWKZ/) | Modelos electorales | ver web | ✅ Diapositivas revisadas |
| P55 | 12-nov | [DfpyhzODX75](https://www.instagram.com/datogami/p/DfpyhzODX75/) | SVM | ver web | ✅ Diapositivas revisadas |
| P56 | 23-nov | [DgFbr9YDale](https://www.instagram.com/datogami/p/DgFbr9YDale/) | Cinco habilidades | ver web | ✅ Diapositivas revisadas |
| P57 | 27-nov | [DgPl7rYjYNi](https://www.instagram.com/datogami/p/DgPl7rYjYNi/) | DBSCAN | ver web | ✅ Diapositivas revisadas |
| P58 | 26-dic | [DhaaQPRCDQx](https://www.instagram.com/datogami/p/DhaaQPRCDQx/) | Roadmap de 18 pasos | ver web | ✅ Diapositivas revisadas |
| P59 | 28-dic | [Dhfj241Ddcl](https://www.instagram.com/datogami/p/Dhfj241Ddcl/) | Git | ver web | ✅ Diapositivas revisadas |
| P60 | 1-ene-2027 | [Dhp6eBLjaqI](https://www.instagram.com/datogami/p/Dhp6eBLjaqI/) | Resumen de 2026 de la cuenta (métricas propias, no incluida) | — | ➖ Excluida |

### Blog de datogami.com (incorporado a la web el 1-ene-2027)

| Artículo | Sección en la web |
|---|---|
| valores-faltantes-python-missingno | Valores faltantes |
| csv-o-parquet | CSV o Parquet |
| que-es-un-hiperparametro | Hiperparámetros |
| aprendizaje-por-atajos | Aprendizaje por atajos (simulación reproducida: 95 %/55 % y 77 %/77 %) |
| data-drift-concept-drift-machine-learning | Data drift |
| guia-xgboost | XGBoost por dentro |
| que-son-los-embeddings, atencion-transformers-explicada | Atención |

Sin incorporar: Git y roadmap (ya cubiertos), y el artículo sobre predicción del tiempo. El final de atajos, atención, XGBoost y embeddings se leyó e incorporó el 2-ene-2027.

### Reels (texto de cada publicación)

Incorporado: limpieza y tipos de huecos, atípicos, codificación y escalado, fuga de datos, SQL (COUNT y nulos, CTE, ventanas, NoSQL), memoria en pandas, acierto engañoso y tasa base, regresión frente a clasificación, ensembles, supuestos de la regresión lineal, teorema central del límite, lecturas engañosas y herramientas.

Sin incorporar: reels de fútbol, actualidad, publicidad y anuncios de la comunidad.

## 13. Huecos abiertos y decisiones

**Huecos detectados** (se cierran con publicaciones posteriores o con contenido propio):

- Definición de modelo predictivo y tipos de aprendizaje.
- Limpieza de datos y EDA.
- Ingeniería de características.
- Validación cruzada y fuga de datos: cubiertos en la web.
- Elección de métricas según el problema (la matriz de confusión para clasificación ya está, [P03]; faltan regresión y clustering).
- Cuándo usar cada biblioteca.

**Cambios en la estructura:**

- Con P02 se creó la **sección 0, Base matemática**: no encajaba en ninguna fase del flujo.

## 14. Glosario (se amplía con cada publicación)

| Término | Definición | Origen |
|---|---|---|
| Modelo base (*baseline*) | Modelo simple de partida contra el que se comparan los demás. | [P01] |
| Conjunto de entrenamiento | Datos con los que el modelo aprende. | [P01] |
| Conjunto de validación | Datos para comparar y ajustar el modelo durante el desarrollo. | [P01] |
| Conjunto de prueba | Datos que se reservan para la evaluación final. | [P01] |
| Iterar | Repetir el ciclo de ajustar características o cambiar de modelo y volver a evaluar. | [P01] |
| Matriz de confusión | Tabla que cruza las clases reales con las predichas. | [P03] |
| Error tipo I / tipo II | Falso positivo / falso negativo. | ✚ Nuestro (corrige [P03]) |
| Precisión | De los predichos positivos, cuántos lo son. | ✚ Nuestro (término de [P03]) |
| *Recall* | De los positivos reales, cuántos se detectan. | ✚ Nuestro (término de [P03]) |
| Función de costo | Medida del error del modelo, que el entrenamiento intenta minimizar. | ✚ Nuestro (término de [P02]) |
| Descenso de gradiente | Método que ajusta los parámetros paso a paso en la dirección que reduce el costo. | ✚ Nuestro (término de [P02]) |
| PCA | Técnica que resume muchas variables en pocas componentes. | ✚ Nuestro (término de [P02]) |
| Entropía | Medida de la incertidumbre o mezcla en un conjunto de datos. | ✚ Nuestro (término de [P02]) |
