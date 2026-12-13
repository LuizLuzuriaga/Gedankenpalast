r"""Genera t7_repaso.tex y t7_debate.tex desde content_t7.py (HTML -> LaTeX) y los compila."""
import pathlib, sys, re
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE.parent)); sys.path.insert(0, str(HERE.parent / "t6"))
import lib, fixtex
from html2tex import h2t
from content_t7 import T

PRE = (HERE / "_pre.txt").read_text(encoding="utf-8")
src6 = (HERE.parent / "t6" / "build_t6_tex.py").read_text(encoding="utf-8")
PORTADA = re.search(r'PORTADA = r"""(.*?)"""', src6, re.S).group(1).replace("Tema 6", "Tema 7")
def portada(kind, resumen, kw, abstract, kwen):
    return PORTADA.replace("@@KIND@@", kind).replace("@@RES@@", resumen).replace("@@KW@@", kw).replace("@@ABS@@", abstract).replace("@@KWEN@@", kwen)
REFS = r"""
\subsubsection*{Referencias}
\begin{itemize}[leftmargin=*,itemsep=0pt]
\item Klugman, S. A., Panjer, H. H. y Willmot, G. E. \emph{Loss Models: From Data to Decisions}. Wiley.
\item W\"uthrich, M. V. y Merz, M. \emph{Financial Modeling, Actuarial Valuation and Solvency in Insurance}. Springer.
\item Vasicek, O. (1977). An equilibrium characterization of the term structure. \emph{Journal of Financial Economics}.
\item Hull, J. y White, A. (1990). Pricing interest-rate-derivative securities. \emph{Review of Financial Studies}.
\item Cox, J. C., Ingersoll, J. E. y Ross, S. A. (1985). A theory of the term structure of interest rates. \emph{Econometrica}.
\item Brigo, D. y Mercurio, F. \emph{Interest Rate Models: Theory and Practice}. Springer.
\item EIOPA. \emph{Technical documentation of the risk-free interest rate term structure}.
\item Directiva 2009/138/CE (Solvencia II), NIIF 17 y Reglamento Delegado (UE) 2015/35.
\end{itemize}
"""
REP_T = ["Por qu\\'e la FFT eval\\'ua el XL y el Stop-Loss no la necesita", "Calibrar Vasicek bajo $Q$ y bajo $P$", "Bajada de tipos frente a rescate masivo y reverse stress"]
DEB_T = ["Stop-Loss frente a XL", "Transferencia de riesgo con $D$ por encima del VaR", "Riesgo de contrapartida del reasegurador", "El papel de la malla $(m,h)$ en el VaR retenido", "Calibrar el ESG sin swaptions", "Modelo de tipos con tipos negativos", "Risk-Neutral frente a Real-World para el Consejo", "Volumen y timing del rescate din\\'amico", "Calibraci\\'on de $k$ y $m$", "Estrategias para mitigar el coste del rescate"]
def cuerpo(items, titles, kind, label):
    o = [f"\n\\section{{Tema 7: Convoluci\\'on avanzada, ESG y test de estr\\'es}}\n\\label{{sec:tema7{kind}}}\n\\noindent\nRespuestas {'razonadas a las tres preguntas de repaso' if kind=='repaso' else 'argumentadas a las diez preguntas de debate'} del tema. Material de referencia: diapositivas del Tema 7 (Prof. Hugo Gonz\\'alez Riera). Las cifras proceden del taller (Excel, Python y R).\n"]
    for i, (it, tt) in enumerate(zip(items, titles), 1):
        o.append(f"\n\\subsection{{{label} {i} -- {tt}}}\n\n\\noindent\\textbf{{Enunciado.}} {h2t(it['q']).strip()}\n\n{h2t(it['a'])}")
    return "".join(o) + REFS
def build():
    r = PRE + portada("repaso", "Respuestas razonadas a las tres preguntas de repaso del tema. Tema 7 (Convoluci\\'on avanzada, ESG y test de estr\\'es): FFT frente a reaseguro, calibraci\\'on de Vasicek bajo Q y P y choques de tipos y rescates.", "FFT, reaseguro, ESG, Vasicek, rescate, test de estr\\'es, preguntas de repaso",
        "Class work for Topic 7 of Actuarial Mathematics of Stability and Solvency of Insurance Activity: review questions on FFT, reinsurance, economic scenario generators and stress tests.", "FFT, reinsurance, ESG, Vasicek, surrender, stress test, review questions") + cuerpo(T["repaso"], REP_T, "repaso", "Pregunta") + "\n\\end{document}\n"
    d = PRE + portada("debate", "Respuestas argumentadas a las diez preguntas de debate del tema. Tema 7 (Convoluci\\'on avanzada, ESG y test de estr\\'es): Stop-Loss y XL, contraparte, malla de la FFT, calibraci\\'on del ESG, tipos negativos, rescate din\\'amico y su mitigaci\\'on.", "reaseguro, FFT, ESG, contraparte, rescate din\\'amico, debate",
        "Class debate for Topic 7 of Actuarial Mathematics of Stability and Solvency of Insurance Activity: reinsurance design, counterparty risk, FFT grid, ESG calibration and surrender options.", "reinsurance, FFT, ESG, counterparty, surrender option, debate") + cuerpo(T["debate"], DEB_T, "debate", "Debate") + "\n\\end{document}\n"
    for nm, txt in (("t7_repaso.tex", r), ("t7_debate.tex", d)):
        txt = txt.replace("¿", r"\textquestiondown{}").replace("¡", r"\textexclamdown{}").replace("«", r"\guillemotleft{}").replace("»", r"\guillemotright{}")
        (HERE / nm).write_text(txt, encoding="utf-8"); fixtex.fix(HERE / nm); print(nm, lib.compile_tex(HERE / nm))
if __name__ == "__main__": build()
