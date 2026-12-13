r"""Genera t8_repaso.tex y t8_debate.tex con la estructura de los demás temas y los compila (Tectonic o MiKTeX)."""
import pathlib, sys, re
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent)); sys.path.insert(0, str(HERE.parent / "t6"))
import lib, fixtex

PRE = (HERE / "_pre.txt").read_text(encoding="utf-8")
src6 = (HERE.parent / "t6" / "build_t6_tex.py").read_text(encoding="utf-8")
PORTADA = re.search(r'PORTADA = r"""(.*?)"""', src6, re.S).group(1).replace("Tema 6", "Tema 8")

def portada(kind, resumen, kw, abstract, kwen):
    return PORTADA.replace("@@KIND@@", kind).replace("@@RES@@", resumen).replace("@@KW@@", kw).replace("@@ABS@@", abstract).replace("@@KWEN@@", kwen)

REFS = r"""
\subsubsection*{Referencias}
\begin{itemize}[leftmargin=*,itemsep=0pt]
\item Lundberg, F. (1903). \emph{Approximerad Framst\"allning av Sannolikhetsfunktionen}. Almqvist \& Wiksell, Uppsala.
\item Cram\'er, H. (1930). On the mathematical theory of risk. \emph{Skandia Jubilee Volume}, Estocolmo.
\item Asmussen, S. y Albrecher, H. (2010). \emph{Ruin Probabilities}, 2.\textordfeminine{} ed. World Scientific.
\item Klugman, S. A., Panjer, H. H. y Willmot, G. E. (2019). \emph{Loss Models: From Data to Decisions}, 5.\textordfeminine{} ed. Wiley.
\item Gerber, H. U. (1979). \emph{An Introduction to Mathematical Risk Theory}. S.S. Huebner Foundation.
\item Rolski, T., Schmidli, H., Schmidt, V. y Teugels, J. (1999). \emph{Stochastic Processes for Insurance and Finance}. Wiley.
\item Mikosch, T. (2009). \emph{Non-Life Insurance Mathematics}, 2.\textordfeminine{} ed. Springer.
\item Directiva 2009/138/CE (Solvencia II) y Reglamento Delegado (UE) 2015/35.
\end{itemize}
"""

REPASO = r"""
\section{Tema 8: Din\'amica del super\'avit y teor\'ia actuarial de la ruina}
\label{sec:tema8repaso}
\noindent
Respuestas razonadas a las tres preguntas de repaso del tema. Material de referencia: diapositivas del Tema 8 (Prof. Hugo Gonz\'alez Riera). Las cifras proceden del taller (Excel, Python y R) sobre la cartera base: $\lambda=100$ siniestros/a\~no, $\mu=1.000$ \euro, $\theta=20\%$, $c=120.000$ \euro/a\~no.

\subsection{Pregunta 1 -- Qu\'e mide el coeficiente de ajuste $R$}

\noindent\textbf{Enunciado.} Explica con tus propias palabras qu\'e mide el coeficiente de ajuste $R$ y c\'omo se relaciona con el recargo de seguridad $\theta$ y con la pesadez de la cola de la severidad.

\paragraph{Planteamiento.} $R$ es la velocidad exponencial con que cae la probabilidad de ruina al aumentar el capital; se interpreta, se relaciona con $\theta$ (derivada de $h$ en 0) y con la cola (v\'ia la generatriz $M_X$), y se comprueba con tres severidades de igual media.

\subsubsection*{1. Definici\'on e interpretaci\'on}
$R>0$ es la \'unica ra\'iz positiva de $\lambda[M_X(R)-1]=cR$, con $M_X(r)=E[e^{rX}]$. Se deduce exigiendo que $e^{-RU(t)}$ sea una \emph{martingala}: es el exponente que compensa exactamente la deriva de las primas con el riesgo de los siniestros. Se mide en 1/\euro{} y $1/R$ es la \emph{escala de capital}: cada $1/R$ euros adicionales dividen $\psi(u)$ por $e\approx2{,}7$ (con la cartera base, $1/R=6.000$ \euro). El capital para una seguridad dada es del orden de $\ln(1/\varepsilon)/R$: un solo n\'umero resume la robustez de la cartera.

\subsubsection*{2. Relaci\'on con $\theta$}
La funci\'on $h(r)=\lambda[M_X(r)-1]-cr$ es convexa, $h(0)=0$ y $h'(0)=-\theta\lambda\mu<0$. Cuanto mayor es $\theta$, m\'as profundo es el valle y antes vuelve a cortar el eje: $R$ crece. En la exponencial $R=\theta/[(1+\theta)\mu]$; de $\theta=10\%$ a $30\%$, $R$ pasa de $0{,}909\cdot10^{-4}$ a $2{,}308\cdot10^{-4}$ ($\times2{,}54$). Si $\theta\to0$, $R\to0$; si $\theta\le0$ no hay ra\'iz positiva y la ruina es segura. (La ra\'iz trivial $r=0$ se excluye al buscar $R$.)

\subsubsection*{3. Relaci\'on con la cola}
Con la misma media (1.000 \euro) y los mismos $\theta$:
\begin{center}
\small
\begin{tabular}{lcrrrr}
\toprule
Severidad & CV$^2$ & $R$ ($\theta=10\%$) & $R$ ($\theta=20\%$) & $R$ ($\theta=30\%$) & Capital exacto\\
\midrule
Erlang-2 & 0,5 & 1,225 & 2,268 & 3,168 & 22.654 \euro\\
Exponencial & 1 & 0,909 & 1,667 & 2,308 & 30.696 \euro\\
Hiperexponencial & 3 & 0,439 & 0,781 & 1,055 & 64.589 \euro\\
\bottomrule
\end{tabular}
\end{center}
($R$ en unidades de $10^{-4}$ por \euro; capital para $\varepsilon=0{,}5\%$.) De CV$^2=1$ a $3$, $R$ se divide por $2{,}13$ y el capital se multiplica por $2{,}1$ ($2{,}85$ veces el de la Erlang-2). Si la cola es tan pesada que $M_X(r)=\infty$ para $r>0$ (Pareto, lognormal), $R$ no existe.

\paragraph{Conclusi\'on.} $R$ sube con el margen de prima y baja con la variabilidad: es la palanca de tarifa ($\theta$) y de l\'imites de suscripci\'on (acotar la cola).

\subsection{Pregunta 2 -- Por qu\'e la desigualdad de Lundberg es una cota}

\noindent\textbf{Enunciado.} \textquestiondown Por qu\'e la desigualdad de Lundberg es una cota y no un valor exacto? \textquestiondown En qu\'e caso particular visto en esta sesi\'on coinciden ambos?

\paragraph{Planteamiento.} Se demuestra la cota, se identifica exactamente lo que descarta (el d\'eficit en la ruina) y se contrasta con el caso exponencial, donde la probabilidad exacta es conocida.

\subsubsection*{1. La cota y lo que pierde}
Con $M(t)=e^{-RU(t)}$ martingala y $\tau$ el tiempo de ruina, el teorema de parada da $e^{-Ru}=E[M(\tau\wedge T)]\ge E[e^{-RU(\tau)};\tau\le T]$. Al ocurrir la ruina el superávit no cae justo a $0$, sino que salta por debajo: $U(\tau)<0$ y $e^{-RU(\tau)}>1$. Haciendo $T\to\infty$ se obtiene la identidad exacta
\[
\psi(u)=\frac{e^{-Ru}}{E\big[e^{-RU(\tau)}\mid\tau<\infty\big]},
\]
de modo que la cota $e^{-Ru}$ \emph{ignora el d\'eficit en la ruina}: ser\'ia exacta solo si el d\'eficit fuera nulo. Adem\'as descarta las trayectorias sin ruina, que aportan $\ge0$.

\subsubsection*{2. El caso exponencial}
Por la propiedad de falta de memoria, el d\'eficit es $\mathrm{Exp}(\mu)$ y $E[e^{R|U(\tau)|}]=1/(1-R\mu)=1+\theta$, luego $\psi(u)=e^{-Ru}/(1+\theta)$, exacta para todo $u$. Cota y exacta comparten el exponente $R$ y difieren en el factor constante $1+\theta=1{,}2$:
\begin{center}
\small
\begin{tabular}{rrrr}
\toprule
$u$ (\euro) & Cota & Exacta & Cota/exacta\\
\midrule
10.000 & 18,89\,\% & 15,74\,\% & 1,20\\
30.000 & 0,674\,\% & 0,561\,\% & 1,20\\
50.000 & 0,024\,\% & 0,020\,\% & 1,20\\
\bottomrule
\end{tabular}
\end{center}

\subsubsection*{3. \textquestiondown Cu\'ando coinciden?}
Estrictamente, nunca con $\theta>0$: coincide la \emph{tasa} de decaimiento $R$, no el valor. El cociente $1+\theta$ tiende a 1 cuando $\theta\to0$ (cartera casi sin margen). En capital la diferencia es peque\~na: $\ln(1+\theta)/R=1.094$ \euro{} ($+3{,}6\%$) en el Caso 1; $+3{,}1\%$ con Erlang-2 y $+5{,}0\%$ con hiperexponencial, porque $u^*$ depende de $\ln\psi$: un error del 20\,\% en la probabilidad es solo un $3{,}6\%$ en capital.

\paragraph{Conclusi\'on.} La cota es prudente y barata. Que la exponencial sea el \'unico caso de f\'ormula cerrada permite medir su sobreestimaci\'on: el 20\,\% en probabilidad y el 3,6\,\% en capital.

\subsection{Pregunta 3 -- Severidad sin funci\'on generatriz finita}

\noindent\textbf{Enunciado.} Si una aseguradora comprueba que su severidad no tiene funci\'on generatriz de momentos finita (cola extremadamente pesada), \textquestiondown qu\'e implicaciones tiene para el c\'alculo del Capital de Frontera y qu\'e alternativas metodol\'ogicas propondr\'ias?

\paragraph{Planteamiento.} Sin $R$ no hay cota de Lundberg ni $u^*=-\ln\varepsilon/R$. Se cuantifica el efecto con severidades Pareto y se enumeran alternativas.

\subsubsection*{1. Implicaci\'on}
La ruina decae como una potencia, no como una exponencial, y el capital se dispara. Con media 1.000 \euro, $\theta=20\%$ y $\varepsilon=0{,}5\%$:
\begin{center}
\small
\begin{tabular}{lrrr}
\toprule
Severidad & Capital asint\'otico & Capital num\'erico (PK) & Frente a la exponencial\\
\midrule
Exponencial & 30.696 \euro & 30.696 \euro & $1\times$\\
Pareto $\alpha=3$ & 61.246 \euro & 89.316 \euro & $2{,}9\times$\\
Pareto $\alpha=2$ & 999.000 \euro & 1.058.938 \euro & $34{,}5\times$\\
\bottomrule
\end{tabular}
\end{center}
Con 60.000 \euro{} la ruina es $0{,}0038\%$ con cola exponencial, $0{,}52\%$ con Pareto 3 (asint\'otica) y $8{,}2\%$ con Pareto 2. La asint\'otica es optimista a capitales moderados: con 61.200 \euro{} la ruina num\'erica en Pareto 3 es $1{,}45\%$, no $0{,}5\%$.

\subsubsection*{2. Alternativas}
\begin{enumerate}[leftmargin=*,itemsep=2pt]
\item \textbf{Aproximaci\'on subexponencial} $\psi(u)\sim\frac1\theta\frac1\mu\int_u^\infty P(X>x)\,dx$, solo asint\'otica.
\item \textbf{Pollaczek--Khinchine num\'erico}: alturas de escalera discretizadas y recursi\'on de Panjer con $N$ geom\'etrica, con cota inferior y superior que controlan la discretizaci\'on (89.316 \euro{} y 1,06 M\euro).
\item \textbf{Simulaci\'on} con reducci\'on de varianza y ruina a horizonte finito $\psi(u,T)$, mucho menos sensible a la cola lejana.
\item \textbf{Acotar la cola con reaseguro de exceso de p\'erdida}: $\min(X,M)$ vuelve a tener generatriz finita y restablece $R$ (con retenci\'on de 2.000 \euro, $R\approx2{,}35\cdot10^{-4}$).
\item \textbf{EVT (Tema 5)}: cuerpo ajustado m\'as GPD en la cola, con intervalos de $\hat\xi$ (si $\hat\xi\ge1$ ni siquiera existe la media).
\item Contraste con el VaR/TVaR anual del modelo interno y con l\'imites de p\'oliza.
\end{enumerate}
\paragraph{Conclusi\'on.} Con cola pesada un \'unico n\'umero $R$ no basta: el capital se calcula num\'ericamente y la cola se gestiona (retenci\'on, l\'imites, reaseguro) antes que se capitaliza.
""" + REFS

DEBATE = r"""
\section{Tema 8: Din\'amica del super\'avit y teor\'ia actuarial de la ruina}
\label{sec:tema8debate}
\noindent
Respuestas argumentadas a las cuatro preguntas para el debate en clase. Material de referencia: diapositivas del Tema 8 (Prof. Hugo Gonz\'alez Riera). Las cifras proceden del taller (Excel, Python y R).

\subsection{Debate 1 -- Capital de Frontera frente a SCR de Solvencia II}

\noindent\textbf{Enunciado.} \textquestiondown Qu\'e relaci\'on existe conceptualmente entre el Capital de Frontera de la teor\'ia de la ruina y el SCR de Solvencia II? \textquestiondown Qu\'e diferencias de horizonte y supuestos hay entre ambos?

\paragraph{Planteamiento.} Misma pregunta de negocio, distinto horizonte y distinta vigilancia. Se descompone el capital de la cartera base en sus fuentes.

\subsubsection*{1. Relaci\'on y diferencias}
Ambos responden a \emph{\textquestiondown cu\'anto capital hace falta para que la probabilidad de insolvencia sea suficientemente baja?}. El SCR (VaR 99,5\,\% a un a\~no de los fondos propios) es la versi\'on de horizonte corto del problema que $\psi(u)$ resuelve para toda la vida del negocio.
\begin{center}
\small
\begin{tabular}{p{2.5cm}p{5.2cm}p{5.2cm}}
\toprule
 & Capital de Frontera $u^*$ & SCR\\
\midrule
Horizonte & Infinito (o $T$ largo), vigilancia continua & Un a\~no, sobre fondos propios\\
Umbral & $\varepsilon$ del Consejo (0,5\,\% del ejemplo) & VaR 99,5\,\% fijado\\
Modelo & $\lambda,\mu,\theta$ constantes & Balance econ\'omico y diversificaci\'on\\
Activos & Ignorados & Modelizados (riesgo de mercado)\\
Naturaleza & Garant\'ia matem\'atica (cota) & Cuantil estimado\\
\bottomrule
\end{tabular}
\end{center}

\subsubsection*{2. La escalera del capital en la cartera base}
\begin{center}
\small
\begin{tabular}{lr}
\toprule
Medida & Capital\\
\midrule
VaR 99,5\,\% de $S(1)$ menos primas (foto anual) & 19.202 \euro\\
$\psi(u,1)\le0{,}5\%$ (ruina en el a\~no, vigilancia continua) & $\approx26.926$ \euro\\
$\psi(u)\le0{,}5\%$ exacta (horizonte infinito) & 30.696 \euro\\
Cota de Lundberg $u^*$ & 31.790 \euro\\
\bottomrule
\end{tabular}
\end{center}
Vigilar el superávit de forma continua durante el año exige un $40\%$ más que mirar solo el cierre (26.926 frente a 19.202); alargar a horizonte infinito suma un $14\%$ y la cota un $3{,}6\%$. Los 19.202 \euro{} no son el SCR (faltan mercado, diversificaci\'on y reaseguro): ilustran el VaR anual neto de primas.

\paragraph{Conclusi\'on.} La teor\'ia de la ruina es el antecedente conceptual del SCR y su \emph{sanity check} anal\'itico: la diferencia de capital entre ambos se explica por el horizonte y por la vigilancia, no por un criterio distinto de prudencia.

\subsection{Debate 2 -- Tarifa agresiva ($\theta=10\%$) frente a prudente ($30\%$)}

\noindent\textbf{Enunciado.} En el Caso 2, \textquestiondown qu\'e otros factores (adem\'as del capital requerido) deber\'ia considerar el Consejo antes de optar por la tarifa agresiva ($\theta=10\%$)?

\paragraph{Planteamiento.} El capital cuenta una parte; el riesgo de par\'ametros y el valor comercial cuentan m\'as.

\subsubsection*{1. Lo que dice el capital}
$\theta=10\%$: 57.233 \euro{} ($R=0{,}91\cdot10^{-4}$); $\theta=30\%$: 21.822 \euro{} ($R=2{,}31\cdot10^{-4}$); la agresiva exige $2{,}6$ veces m\'as capital (35.411 \euro{} m\'as). Al 6\,\% de coste de capital eso son $\approx2.125$ \euro/a\~no, muy por debajo de la diferencia de prima (20.000 \euro/a\~no): el capital no es el argumento principal.

\subsubsection*{2. Riesgo de par\'ametros}
Con el capital fijado en $u^*(\theta)$ y una severidad que sube un $s\%$:
\begin{center}
\small
\begin{tabular}{rrrrr}
\toprule
Alza & Agresiva: $\theta$ ef. & $\psi(u^*)$ & Prudente: $\theta$ ef. & $\psi(u^*)$\\
\midrule
0\,\% & 10,0\,\% & 0,50\,\% & 30,0\,\% & 0,50\,\%\\
2,5\,\% & 7,3\,\% & 2,07\,\% & 26,8\,\% & 0,87\,\%\\
5\,\% & 4,8\,\% & 8,01\,\% & 23,8\,\% & 1,48\,\%\\
7,5\,\% & 2,3\,\% & 29,1\,\% & 20,9\,\% & 2,46\,\%\\
10\,\% & 0\,\% & 100\,\% & 18,2\,\% & 4,00\,\%\\
\bottomrule
\end{tabular}
\end{center}
Con 100 siniestros al a\~no la media estimada tiene un error t\'ipico de $1/\sqrt{100}=10\%$: \textbf{la incertidumbre de estimaci\'on de $\mu$ equivale al margen entero de la tarifa agresiva}.

\subsubsection*{3. Otros factores}
\begin{itemize}[leftmargin=*,itemsep=2pt]
\item Elasticidad de la demanda y cuota ganada: \textquestiondown cu\'anto volumen compensa perder 20.000 \euro/a\~no de margen esperado?
\item Selecci\'on adversa: un precio bajo atrae a los peores riesgos.
\item Riesgo de reservas, inflaci\'on, capacidad y coste del reaseguro, rating y restricciones regulatorias.
\item Rentabilidad: el resultado t\'ecnico esperado por euro de capital es 17,5\,\% (agresiva) y 137,5\,\% (prudente), antes de gastos e impuestos.
\end{itemize}
\paragraph{Conclusi\'on.} La tarifa agresiva no deja colch\'on para el riesgo de modelo; solo es defendible si el volumen ganado lo compensa y se refuerza con reaseguro y vigilancia de la siniestralidad.

\subsection{Debate 3 -- Capital de Frontera con cola muy pesada}

\noindent\textbf{Enunciado.} \textquestiondown Qu\'e ocurre con el Capital de Frontera si la severidad es de cola muy pesada (Pareto, cuya generatriz es infinita y $R$ no existe)? \textquestiondown Qu\'e alternativas tendr\'ia el actuario?

\paragraph{Planteamiento.} Se redefine $u^*=\psi^{-1}(\varepsilon)$, se calcula num\'ericamente y se ve c\'omo el reaseguro XL restablece $R$.

\subsubsection*{1. Capital sin $R$}
Con media 1.000 \euro, $\theta=20\%$, $\varepsilon=0{,}5\%$: Pareto $\alpha=3$ $\to$ 89.316 \euro{} (la asint\'otica da 61.246); Pareto $\alpha=2$ $\to$ 1,06 M\euro{} (asint\'otica 999.000); exponencial 30.696. Cada duplicaci\'on de capital reduce $\psi$ solo como $u^{-(\alpha-1)}$.

\subsubsection*{2. Acotar la cola con reaseguro XL}
Retenci\'on $M$ con recargo del reasegurador del $30\%$ (ilustrado con severidad exponencial):
\begin{center}
\small
\begin{tabular}{rrrrr}
\toprule
Retenci\'on & Margen esperado & $R$ ($10^{-4}$) & $u^*$ Lundberg & Cota con 31.000 \euro\\
\midrule
1.000 & 8.964 & 3,1 & 17.195 & 0,0\,\%\\
2.000 & 15.940 & 2,3 & 22.555 & 0,07\,\%\\
3.000 & 18.506 & 2,0 & 26.655 & 0,2\,\%\\
5.000 & 19.798 & 1,7 & 30.443 & 0,5\,\%\\
Sin reaseguro & 20.000 & 1,7 & 31.790 & 0,6\,\%\\
\bottomrule
\end{tabular}
\end{center}
Con retenci\'on de 2.000 \euro{} el margen esperado baja de 20.000 a 15.940 \euro{} (coste 4.060 \euro/a\~no) y a cambio la cota con 31.000 \euro{} pasa de 0,570\,\% a 0,069\,\%.

\subsubsection*{3. Otras alternativas}
Pollaczek--Khinchine num\'erico con Panjer (con cotas inferior y superior), simulaci\'on a horizonte finito, EVT (cuerpo m\'as GPD con intervalos de $\hat\xi$) y contraste con el VaR/TVaR anual del modelo interno.

\paragraph{Conclusi\'on.} Con cola pesada la cola es un riesgo de gesti\'on (retenci\'on, l\'imites, reaseguro) antes que de capital: el reaseguro XL convierte una cola sin $R$ en una cartera con capital de frontera finito, a costa de margen.

\subsection{Debate 4 -- Inversi\'on del superávit}

\noindent\textbf{Enunciado.} \textquestiondown C\'omo cambiar\'ia tu interpretaci\'on del Capital de Frontera si supieras que la aseguradora invierte su super\'avit en activos con rendimiento, en lugar de mantenerlo sin rentabilidad?

\paragraph{Planteamiento.} Con rentabilidad determinista $\delta$, $dU=(\delta U+c)dt-dS$. Se simula a 30 a\~nos (40.000 trayectorias).

\subsubsection*{1. Rentabilidad determinista}
\begin{center}
\small
\begin{tabular}{rrrr}
\toprule
Capital & $\delta=0$ (exacta 15,74 / 2,97 / 0,56) & $\delta=2\%$ & $\delta=4\%$\\
\midrule
10.000 \euro & 15,68\,\% & 15,42\,\% & 15,15\,\%\\
20.000 \euro & 3,01\,\% & 2,87\,\% & 2,76\,\%\\
30.000 \euro & 0,63\,\% & 0,59\,\% & 0,54\,\%\\
\bottomrule
\end{tabular}
\end{center}
La cota sigue siendo exponencial y $\psi$ baja: el capital de frontera cl\'asico es \emph{conservador}. Pero el efecto es modesto: la rentabilidad solo se aplica al capital libre ($\delta u=300$--$1.200$ \euro/a\~no frente a 20.000 \euro{} de margen t\'ecnico). Lo que pesa en ALM es el rendimiento de las provisiones t\'ecnicas (el flotante entre cobro y pago), que este modelo no recoge.

\subsubsection*{2. Activos de riesgo}
Con rentabilidad estoc\'astica el decaimiento de $\psi(u)$ pasa de exponencial a \emph{potencial}: la volatilidad del activo puede arruinar la cartera aunque los siniestros no lo hagan. El capital de frontera ya no se obtiene con $R$ y hay que simular el conjunto activo--pasivo (el riesgo de mercado del SCR).

\paragraph{Conclusi\'on.} El Capital de Frontera cl\'asico es una cota para «capital sin rentabilidad»: con activos seguros se relaja poco; con activos de riesgo puede ser insuficiente.
""" + REFS

def build():
    r = PRE + portada("repaso", "Respuestas razonadas a las tres preguntas de repaso del tema. Tema 8 (Din\\'amica del super\\'avit y teor\\'ia actuarial de la ruina): coeficiente de ajuste, desigualdad de Lundberg como cota y capital de frontera con colas pesadas.",
        "teor\\'ia de la ruina, coeficiente de ajuste, desigualdad de Lundberg, capital de frontera, preguntas de repaso",
        "Class work for Topic 8 of Actuarial Mathematics of Stability and Solvency of Insurance Activity: review questions on ruin theory, the adjustment coefficient and the boundary capital.",
        "ruin theory, adjustment coefficient, Lundberg inequality, boundary capital, review questions") + REPASO + "\n\\end{document}\n"
    d = PRE + portada("debate", "Respuestas argumentadas a las cuatro preguntas de debate del tema. Tema 8 (Din\\'amica del super\\'avit y teor\\'ia actuarial de la ruina): capital de frontera frente al SCR, tarifa agresiva frente a prudente, colas pesadas e inversi\\'on del super\\'avit.",
        "teor\\'ia de la ruina, capital de frontera, SCR, tarifa, colas pesadas, debate",
        "Class debate for Topic 8 of Actuarial Mathematics of Stability and Solvency of Insurance Activity: boundary capital versus SCR, pricing strategy, heavy tails and investment of the surplus.",
        "ruin theory, boundary capital, SCR, pricing, heavy tails, debate") + DEBATE + "\n\\end{document}\n"
    for nm, txt in (("t8_repaso.tex", r), ("t8_debate.tex", d)):
        txt = txt.replace("¿", r"\textquestiondown{}").replace("¡", r"\textexclamdown{}").replace("«", r"\guillemotleft{}").replace("»", r"\guillemotright{}")
        (HERE / nm).write_text(txt, encoding="utf-8"); fixtex.fix(HERE / nm)
        print(nm, lib.compile_tex(HERE / nm))

if __name__ == "__main__":
    build()
