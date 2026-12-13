"""Genera t8_practica.xlsx (fórmulas vivas con valores en caché) para el Tema 8: teoría de la ruina."""
import os, numpy as np, xlsxwriter
from scipy import optimize

OUT = os.environ.get("T8_OUT", "t8_practica.xlsx")
wb = xlsxwriter.Workbook(OUT)
H = wb.add_format({"bold": 1, "bg_color": "#1559A6", "font_color": "white", "border": 1, "align": "center", "valign": "vcenter", "text_wrap": 1})
T = wb.add_format({"bold": 1, "font_size": 14}); I = wb.add_format({"italic": 1, "font_color": "#57667A"})
IN = wb.add_format({"bg_color": "#FFF2CC", "border": 1, "num_format": "#,##0.########"}); REF = wb.add_format({"bg_color": "#E6EEF7", "border": 1, "italic": 1, "num_format": "#,##0.00"})
N0 = wb.add_format({"border": 1, "num_format": "#,##0"}); N2 = wb.add_format({"border": 1, "num_format": "#,##0.00"}); N4 = wb.add_format({"border": 1, "num_format": "0.0000"})
N7 = wb.add_format({"border": 1, "num_format": "0.0000000"}); N9 = wb.add_format({"border": 1, "num_format": "0.000000000"}); PCT = wb.add_format({"border": 1, "num_format": "0.000%"}); PCT1 = wb.add_format({"border": 1, "num_format": "0.0%"})
TX = wb.add_format({"border": 1}); OKF = wb.add_format({"border": 1, "align": "center", "bold": 1}); BOLD = wb.add_format({"bold": 1, "border": 1, "num_format": "#,##0", "bg_color": "#EAF2E3"})

lam, mu, th, eps = 100., 1000., .2, .005
c = (1 + th) * lam * mu; R0 = th / ((1 + th) * mu)
Rf = lambda t, m=mu: t / ((1 + t) * m)
uex = lambda t, e=eps, m=mu: (1 + t) * m / t * np.log(1 / (e * (1 + t)))
psi = lambda u, t=th, m=mu: np.exp(-Rf(t, m) * u) / (1 + t)

# ================================ Casos ================================
cs = wb.add_worksheet("Casos"); cs.set_column("A:A", 60); cs.set_column("B:G", 17)
cs.write("A1", "Casos 1 y 2 · cota de Lundberg, ψ(u) exacta y capital de frontera (severidad exponencial)", T); cs.write("A2", "Amarillo = entrada · azul = valor de referencia calculado en Python · Luiz Luzuriaga · MUCAF", I)
for i, (lab, v) in enumerate([("λ (siniestros/año)", lam), ("μ (severidad media, €)", mu), ("θ (recargo de seguridad)", th), ("ε (límite corporativo de ruina)", eps)]):
    cs.write(3 + i, 0, lab, TX); cs.write(3 + i, 1, v, IN)
rows = [("c = (1+θ)λμ  (primas/año)", "=(1+B6)*B4*B5", c, N0), ("R = θ/[(1+θ)μ]  (por €)", "=B6/((1+B6)*B5)", R0, N9),
        ("1/R: escala de capital (€)", "=1/B10", 1 / R0, N0), ("u* por la cota de Lundberg = −ln(ε)/R", "=-LN(B7)/B10", -np.log(eps) / R0, BOLD), ("u* exacto = (1/R)·ln[1/(ε(1+θ))]", "=(1/B10)*LN(1/(B7*(1+B6)))", uex(th), BOLD),
        ("Margen de conservadurismo (€)", "=B12-B13", -np.log(eps) / R0 - uex(th), N0), ("Margen relativo", "=B12/B13-1", -np.log(eps) / R0 / uex(th) - 1, PCT1), ("Comprobación: ln(1+θ)/R (€)", "=LN(1+B6)/B10", np.log(1 + th) / R0, N0),
        ("Deriva esperada θλμ (€/año)", "=B6*B4*B5", th * lam * mu, N0)]
for i, (lab, f, v, fm) in enumerate(rows): cs.write(8 + i, 0, lab, TX); cs.write_formula(8 + i, 1, f, fm, float(v))
cs.write(18, 0, "Tabla de Excel de la diapositiva: ψ(u) según el capital inicial", T)
for j, h in enumerate(["u (capital)", "Cota Lundberg e^(−Ru)", "ψ(u) exacta", "Sobreestimación (pp)", "Cociente cota/exacta"]): cs.write(19, j, h, H)
cs.set_row(19, 32)
for i, u in enumerate((10000, 20000, 30000, 40000, 50000)):
    r = 21 + i; b = np.exp(-R0 * u); e = b / (1 + th)
    cs.write(20 + i, 0, u, IN); cs.write_formula(20 + i, 1, f"=EXP(-$B$10*A{r})", PCT, b); cs.write_formula(20 + i, 2, f"=(1/(1+$B$6))*EXP(-$B$10*A{r})", PCT, e)
    cs.write_formula(20 + i, 3, f"=(B{r}-C{r})*100", N4, (b - e) * 100); cs.write_formula(20 + i, 4, f"=B{r}/C{r}", N4, 1 + th)
cs.write(26, 0, "¿Bastan 31.000 €? (capital propuesto)", TX); cs.write(26, 1, 31000, IN)
cs.write(27, 0, "ψ exacta con ese capital", TX); cs.write_formula(27, 1, "=(1/(1+B6))*EXP(-B10*B27)", PCT, psi(31000)); cs.write(28, 0, "Cota de Lundberg con ese capital", TX); cs.write_formula(28, 1, "=EXP(-B10*B27)", PCT, np.exp(-R0 * 31000))
cs.write(29, 0, "¿Cumple el límite ε con la probabilidad exacta?", TX); cs.write_formula(29, 1, '=IF(B28<=B7,"Sí","No")', OKF, "Sí"); cs.write(30, 0, "¿La cota «certifica» el cumplimiento?", TX); cs.write_formula(30, 1, '=IF(B29<=B7,"Sí","No")', OKF, "No")
cs.write(32, 0, "Estrés de severidad con tarifa fija", T)
cs.write(33, 0, "Nueva severidad media (€)", TX); cs.write(33, 1, 1100, IN)
t2 = c / (lam * 1100) - 1
cs.write(34, 0, "θ efectivo = c/(λμ') − 1", TX); cs.write_formula(34, 1, "=B9/(B4*B34)-1", PCT, t2)
cs.write(35, 0, "ψ(31.000) con la severidad estresada", TX); cs.write_formula(35, 1, "=(1/(1+B35))*EXP(-B35/((1+B35)*B34)*B27)", PCT, psi(31000, t2, 1100))
cs.write(36, 0, "Antes del estrés", TX); cs.write_formula(36, 1, "=B28", PCT, psi(31000))
ch = wb.add_chart({"type": "line"}); ch.add_series({"name": "Cota de Lundberg", "categories": "=Casos!$A$21:$A$25", "values": "=Casos!$B$21:$B$25", "line": {"color": "#B03A2E"}})
ch.add_series({"name": "ψ(u) exacta", "categories": "=Casos!$A$21:$A$25", "values": "=Casos!$C$21:$C$25", "line": {"color": "#1559A6"}}); ch.set_title({"name": "Probabilidad de ruina según el capital (escala log)"})
ch.set_y_axis({"log_base": 10, "min": 0.0001, "max": 1, "num_format": "0.00%"}); ch.set_size({"width": 560, "height": 320}); cs.insert_chart("D4", ch)

# ================================ Recargo (Caso 2) ================================
rc = wb.add_worksheet("Recargo"); rc.set_column("A:G", 17)
rc.write("A1", "Caso 2 · capital de frontera según el recargo θ (λ=100, μ=1.000 €, ε=0,5 %)", T)
rc.write("A3", "μ (€)", TX); rc.write("B3", 1000, IN); rc.write("A4", "ε", TX); rc.write("B4", .005, IN)
for j, h in enumerate(["θ", "R (por €)", "u* exacto (€)", "u* Lundberg (€)", "Ahorro vs fila anterior (€)", "Capital relativo al θ=30 %"]): rc.write(5, j, h, H)
rc.set_row(5, 32)
ths = [.05, .10, .15, .20, .25, .30, .35, .40, .50]
for i, t in enumerate(ths):
    r = 7 + i; rc.write(6 + i, 0, t, IN); rc.write_formula(6 + i, 1, f"=A{r}/((1+A{r})*$B$3)", N9, Rf(t)); rc.write_formula(6 + i, 2, f"=(1/B{r})*LN(1/($B$4*(1+A{r})))", N0, uex(t)); rc.write_formula(6 + i, 3, f"=-LN($B$4)/B{r}", N0, -np.log(eps) / Rf(t))
    if i: rc.write_formula(6 + i, 4, f"=C{r}-C{r-1}", N0, uex(t) - uex(ths[i - 1]))
    rc.write_formula(6 + i, 5, f"=C{r}/$C$12", N4, uex(t) / uex(.3))
rc.write(16, 0, "Con θ=10 % el capital es", TX); rc.write_formula(16, 1, "=C8", N0, uex(.1)); rc.write(17, 0, "Con θ=30 % el capital es", TX); rc.write_formula(17, 1, "=C12", N0, uex(.3))
rc.write(18, 0, "Reducción", TX); rc.write_formula(18, 1, "=B18/B17-1", PCT1, uex(.3) / uex(.1) - 1); rc.write(19, 0, "La tarifa agresiva exige × veces más capital", TX); rc.write_formula(19, 1, "=B17/B18", N2, uex(.1) / uex(.3))
ch = wb.add_chart({"type": "line"}); ch.add_series({"name": "u* exacto", "categories": "=Recargo!$A$7:$A$15", "values": "=Recargo!$C$7:$C$15", "line": {"color": "#1559A6"}})
ch.add_series({"name": "u* Lundberg", "categories": "=Recargo!$A$7:$A$15", "values": "=Recargo!$D$7:$D$15", "line": {"color": "#B03A2E", "dash_type": "dash"}}); ch.set_title({"name": "Capital de frontera: decreciente y convexo en θ"}); ch.set_size({"width": 520, "height": 300}); rc.insert_chart("H3", ch)

# ================================ R_general ================================
rg = wb.add_worksheet("R_general"); rg.set_column("A:A", 38); rg.set_column("B:L", 15)
rg.write("A1", "Coeficiente de ajuste por bisección: Erlang-2 e hiperexponencial (excluye la raíz trivial r=0)", T)
rg.write("A3", "λ", TX); rg.write("B3", lam, IN); rg.write("A4", "c (primas/año)", TX); rg.write("B4", c, IN); rg.write("A5", "θ", TX); rg.write("B5", th, IN); rg.write("A6", "μ", TX); rg.write("B6", mu, IN); rg.write("A7", "ε", TX); rg.write("B7", eps, IN)
h_er = lambda r: lam * ((1 - 500 * r) ** -2.0 - 1) - c * r
h_hy = lambda r: lam * (.8 / (1 - 500 * r) + .2 / (1 - 3000 * r) - 1) - c * r
def bis(h, lo, hi, n=40):
    out = []
    for _ in range(n):
        m = (lo + hi) / 2; hm = h(m); out.append((lo, hi, m, hm)); lo, hi = (m, hi) if hm < 0 else (lo, m)
    return out
for blk, (nm, h, lo0, hi0, fh, col0) in enumerate((("Erlang-2: h(r)=λ[(1−500r)^−2 −1] − c r", h_er, 2e-4, 3e-4, "=$B$3*((1-500*{m})^-2-1)-$B$4*{m}", 0), ("Hiperexponencial: h(r)=λ[0,8/(1−500r)+0,2/(1−3000r)−1] − c r", h_hy, 1e-5, 2.5e-4, "=$B$3*(0.8/(1-500*{m})+0.2/(1-3000*{m})-1)-$B$4*{m}", 6))):
    c0 = 9 if blk == 0 else 9; base = 0 if blk == 0 else 6
    rg.write(8, base, nm, T) if blk == 0 else rg.write(8, 7, nm, T)
    cl = (0, 1, 2, 3, 4) if blk == 0 else (7, 8, 9, 10, 11)
    for j, hd in enumerate(["iter", "lo", "hi", "mid", "h(mid)"]): rg.write(9, cl[j], hd, H)
    seq = bis(h, lo0, hi0)
    for k, (lo, hi, m, hm) in enumerate(seq):
        r = 11 + k; L = lambda j: "ABCDEFGHIJKLMNOP"[cl[j]]
        rg.write(10 + k, cl[0], k + 1, N0)
        if k == 0: rg.write(10 + k, cl[1], lo0, IN); rg.write(10 + k, cl[2], hi0, IN)
        else:
            rg.write_formula(10 + k, cl[1], f"=IF({L(4)}{r-1}<0,{L(3)}{r-1},{L(1)}{r-1})", N9 if False else wb.add_format({"border": 1, "num_format": "0.000000E+00"}), lo)
            rg.write_formula(10 + k, cl[2], f"=IF({L(4)}{r-1}<0,{L(2)}{r-1},{L(3)}{r-1})", wb.add_format({"border": 1, "num_format": "0.000000E+00"}), hi)
        rg.write_formula(10 + k, cl[3], f"=({L(1)}{r}+{L(2)}{r})/2", wb.add_format({"border": 1, "num_format": "0.000000E+00"}), m)
        rg.write_formula(10 + k, cl[4], fh.format(m=f"{L(3)}{r}"), wb.add_format({"border": 1, "num_format": "0.000E+00"}), hm)
Re = bis(h_er, 2e-4, 3e-4)[-1][2]; Rh = bis(h_hy, 1e-5, 2.5e-4)[-1][2]
mp_e = lambda r: 1000 * (1 - 500 * r) ** -3.0; mp_h = lambda r: .8 * 500 / (1 - 500 * r) ** 2 + .2 * 3000 / (1 - 3000 * r) ** 2
rg.write(53, 0, "Resumen (R, C y capitales)", T)
for j, hd in enumerate(["Severidad (media 1.000)", "R (por €)", "M'(R)", "C = θμ/(M'(R)−(1+θ)μ)", "u* Lundberg", "u* Cramér = ln(C/ε)/R", "u* exacto (PK numérico)", "Cota / exacto"]): rg.write(54, j, hd, H)
rg.set_row(54, 45)
exact = {"Erlang-2": 22654., "Exponencial": 30696., "Hiperexp.": 64590.}
Rx = R0; mp_x = mu / (1 - mu * R0) ** 2
dat = [("Erlang-2 (CV²=0,5)", Re, mp_e(Re), f"=D{{r}}", "=DER", 22654.), ("Exponencial (CV²=1)", R0, mp_x, None, None, 30696.), ("Hiperexp. (CV²=3)", Rh, mp_h(Rh), None, None, 64590.)]
refs = {0: "=D51", 2: "=K51"}
for i, (nm, R, mp, _, _, ex) in enumerate(dat):
    r = 56 + i; rg.write(55 + i, 0, nm, TX)
    if i == 0: rg.write_formula(55 + i, 1, "=D50", N9 if False else wb.add_format({"border": 1, "num_format": "0.000000E+00"}), R); rg.write_formula(55 + i, 2, "=1000*(1-500*B56)^-3", N2, mp)
    elif i == 1: rg.write_formula(55 + i, 1, "=B5/((1+B5)*B6)", wb.add_format({"border": 1, "num_format": "0.000000E+00"}), R); rg.write_formula(55 + i, 2, "=B6/(1-B6*B57)^2", N2, mp)
    else: rg.write_formula(55 + i, 1, "=K50", wb.add_format({"border": 1, "num_format": "0.000000E+00"}), R); rg.write_formula(55 + i, 2, "=0.8*500/(1-500*B58)^2+0.2*3000/(1-3000*B58)^2", N2, mp)
    C_ = th * mu / (mp - (1 + th) * mu)
    rg.write_formula(55 + i, 3, f"=$B$5*$B$6/(C{r}-(1+$B$5)*$B$6)", N4, C_); rg.write_formula(55 + i, 4, f"=-LN($B$7)/B{r}", N0, -np.log(eps) / R); rg.write_formula(55 + i, 5, f"=LN(D{r}/$B$7)/B{r}", N0, np.log(C_ / eps) / R)
    rg.write(55 + i, 6, ex, REF); rg.write_formula(55 + i, 7, f"=E{r}/G{r}", N4, -np.log(eps) / R / ex)
rg.write(59, 0, "u* exacto: Pollaczek–Khinchine con discretización (Python/R); la exponencial tiene fórmula cerrada.", I)
rg.write(60, 0, "Con la misma media y θ, más variabilidad ⇒ menor R y más capital. R(exp)/R(hiperexp) =", TX); rg.write_formula(60, 5, "=B57/B58", N2, R0 / Rh)

# ================================ Trayectoria ================================
tr = wb.add_worksheet("Trayectoria"); tr.set_column("A:L", 14)
tr.write("A1", "Una trayectoria del superávit con números aleatorios fijos (cada fila es un siniestro)", T)
tr.write("A2", "Cambia u, λ, μ o c y se recalcula: t = suma de −ln(U₁)/λ; X = −μ ln(U₂); ruina si el superávit tras el siniestro es negativo.", I)
tr.write("A4", "u (capital inicial)", TX); tr.write("B4", 10000, IN); tr.write("A5", "λ", TX); tr.write("B5", lam, IN); tr.write("A6", "μ", TX); tr.write("B6", mu, IN); tr.write("A7", "c (primas/año)", TX); tr.write("B7", c, IN)
NC = 150; gseed = None
for seed in range(1, 200):
    g = np.random.default_rng(seed); a, b = g.uniform(size=NC), g.uniform(size=NC); t = np.cumsum(-np.log(a) / lam); X = -mu * np.log(b); U = 10000 + c * t - np.cumsum(X)
    if (U[t <= 1] < 0).any() and U[t <= 1][-1] > 0: gseed = seed; break
g = np.random.default_rng(gseed); a, b = g.uniform(size=NC), g.uniform(size=NC); t = np.cumsum(-np.log(a) / lam); X = -mu * np.log(b); cx = np.cumsum(X); Upost = 10000 + c * t - cx; Upre = 10000 + c * t - (cx - X)
for j, hd in enumerate(["k", "U₁ (uniforme)", "U₂ (uniforme)", "t (años)", "Siniestro X (€)", "Siniestros acumulados", "Superávit antes", "Superávit después", "¿Ruina?", "Primera ruina (t)"]): tr.write(9, j, hd, H)
tr.set_row(9, 32)
fr = None
for k in range(NC):
    r = 11 + k; tr.write(10 + k, 0, k + 1, N0); tr.write(10 + k, 1, float(a[k]), IN); tr.write(10 + k, 2, float(b[k]), IN)
    tr.write_formula(10 + k, 3, f"=-LN(B{r})/$B$5" if k == 0 else f"=D{r-1}-LN(B{r})/$B$5", N4, float(t[k])); tr.write_formula(10 + k, 4, f"=-$B$6*LN(C{r})", N2, float(X[k]))
    tr.write_formula(10 + k, 5, f"=E{r}" if k == 0 else f"=F{r-1}+E{r}", N2, float(cx[k])); tr.write_formula(10 + k, 6, f"=$B$4+$B$7*D{r}-(F{r}-E{r})", N2, float(Upre[k])); tr.write_formula(10 + k, 7, f"=$B$4+$B$7*D{r}-F{r}", N2, float(Upost[k]))
    tr.write_formula(10 + k, 8, f'=IF(H{r}<0,1,0)', N0, int(Upost[k] < 0))
    fr = None if not (Upost[:k + 1] < 0).any() else float(t[np.argmax(Upost < 0)])
    tr.write_formula(10 + k, 9, f'=IF(SUM($I$11:I{r})>0,IF(SUM($I$11:I{r-1})>0,J{r-1},D{r}),"")' if k else f'=IF(I{r}>0,D{r},"")', N4, fr if fr is not None else "")
tr.write("D4", "Primer instante de ruina (años)", TX); tr.write_formula("G4", f'=IF(SUM(I11:I{10+NC})=0,"sin ruina",INDEX(D11:D{10+NC},MATCH(1,I11:I{10+NC},0)))', N4, float(t[np.argmax(Upost < 0)]) if (Upost < 0).any() else "sin ruina")
tr.write("D5", "Déficit en la ruina (€)", TX); tr.write_formula("G5", f'=IF(SUM(I11:I{10+NC})=0,"",-INDEX(H11:H{10+NC},MATCH(1,I11:I{10+NC},0)))', N2, float(-Upost[np.argmax(Upost < 0)]) if (Upost < 0).any() else "")
tr.write("D6", "Superávit mínimo observado (€)", TX); tr.write_formula("G6", f"=MIN(H11:H{10+NC})", N2, float(Upost.min()))
ch = wb.add_chart({"type": "scatter", "subtype": "straight"}); ch.add_series({"name": "U(t) tras cada siniestro", "categories": f"=Trayectoria!$D$11:$D${10+NC}", "values": f"=Trayectoria!$H$11:$H${10+NC}", "line": {"color": "#1559A6"}})
ch.set_title({"name": "Superávit tras cada siniestro"}); ch.set_x_axis({"name": "años", "max": 1.5, "min": 0}); ch.set_size({"width": 560, "height": 320}); tr.insert_chart("L4", ch)

# ================================ Horizonte ================================
ho = wb.add_worksheet("Horizonte"); ho.set_column("A:A", 34); ho.set_column("B:I", 14)
ho.write("A1", "ψ̂(u,T) simulada (100.000 trayectorias por capital, Python) y tiempo característico T*", T)
sim = {10000: [6.93, 10.95, 13.97, 15.39, 15.73], 20000: [.30, 1.09, 2.15, 2.82, 3.00], 30000: [.01, .08, .25, .48, .56]}
for j, hd in enumerate(["u (capital)", "ψ(u) exacta", "T=0,25", "T=0,5", "T=1", "T=2", "T=5"]): ho.write(2, j, hd, H)
for i, (u, v) in enumerate(sim.items()):
    r = 4 + i; ho.write(3 + i, 0, u, IN); ho.write_formula(3 + i, 1, f"=Casos!$C$21*0+(1/(1+Casos!$B$6))*EXP(-Casos!$B$10*A{r})", PCT, psi(u))
    for j, p in enumerate(v): ho.write(3 + i, 2 + j, p / 100, wb.add_format({"bg_color": "#E6EEF7", "border": 1, "italic": 1, "num_format": "0.00%"}))
ho.write(8, 0, "Fracción de ψ(u) recogida", T)
for j, hd in enumerate(["u", "T=1", "T=5"]): ho.write(9, j, hd, H)
for i, (u, v) in enumerate(sim.items()):
    r = 4 + i; ho.write_formula(10 + i, 0, f"=A{r}", N0, u); ho.write_formula(10 + i, 1, f"=E{r}/B{r}", PCT1, v[2] / 100 / psi(u)); ho.write_formula(10 + i, 2, f"=G{r}/B{r}", PCT1, v[4] / 100 / psi(u))
ho.write(14, 0, "Tiempo característico T* ≈ u/(λM'(R) − c)", T)
ho.write(15, 0, "M'(R) = μ/(1−μR)²", TX); ho.write_formula(15, 1, "=Casos!B5/(1-Casos!B5*Casos!B10)^2", N2, mu / (1 - mu * R0) ** 2)
ho.write(16, 0, "Velocidad de llegada a la ruina λM'(R)−c (€/año)", TX); ho.write_formula(16, 1, "=Casos!B4*B16-Casos!B9", N0, lam * mu / (1 - mu * R0) ** 2 - c)
for i, u in enumerate((10000, 20000, 30000)):
    r = 18 + i; ho.write(17 + i, 0, f"T* para u = {u:,}".replace(",", "."), TX); ho.write_formula(17 + i, 1, f"={u}/$B$17", N4, u / (lam * mu / (1 - mu * R0) ** 2 - c)); ho.write_formula(17 + i, 2, f"=4*B{r}", N2, 4 * u / (lam * mu / (1 - mu * R0) ** 2 - c))
ho.write(17, 3, "← 4·T*", I)
ho.write(21, 0, "Duplicar la frecuencia: ψ_doble(u,1)=ψ_base(u,2)", T); ho.write(22, 0, "u=10.000: doble(T=1) · base(T=2) (simulación)", TX); ho.write(22, 1, .1510, REF); ho.write(22, 2, .1547, REF); ho.write(23, 0, "u=20.000: doble(T=1) · base(T=2)", TX); ho.write(23, 1, .0282, REF); ho.write(23, 2, .0279, REF)
ch = wb.add_chart({"type": "line"})
for i, col in enumerate(("#1559A6", "#9A5B12", "#B03A2E")): ch.add_series({"name": f"=Horizonte!$A${4+i}", "categories": "=Horizonte!$C$3:$G$3", "values": f"=Horizonte!$C${4+i}:$G${4+i}", "line": {"color": col}})
ch.set_title({"name": "ψ̂(u,T) crece con T hacia ψ(u)"}); ch.set_size({"width": 520, "height": 300}); ho.insert_chart("F15", ch)

# ================================ XL ================================
xl = wb.add_worksheet("XL"); xl.set_column("A:A", 42); xl.set_column("B:I", 15)
xl.write("A1", "Reaseguro de exceso de pérdida: coste, protección y coeficiente de ajuste de los siniestros retenidos", T)
xl.write("A3", "Recargo del reasegurador", TX); xl.write("B3", .3, IN); xl.write("A4", "Capital disponible (€)", TX); xl.write("B4", 31000, IN)
for j, hd in enumerate(["Retención M (€)", "Coste cedido esperado", "Prima de reaseguro", "Prima neta", "Coste retenido esperado", "Margen esperado", "R (de Python; Solver)", "Comprobación h(R)≈0", "Cota con el capital"]): xl.write(5, j, hd, H)
xl.set_row(5, 45)
def xl_R(M, load=.3):
    ced = lam * mu * np.exp(-M / mu); cn = c - (1 + load) * ced; b = 1 / mu; mg = lambda r: b * np.expm1((r - b) * M) / (r - b) + np.exp((r - b) * M); h = lambda r: lam * (mg(r) - 1) - cn * r
    rs = np.linspace(1e-7, 2e-3, 40000); v = np.array([h(r) for r in rs]); i = np.where((v[:-1] < 0) & (v[1:] >= 0))[0][0]; return optimize.brentq(h, rs[i], rs[i + 1], xtol=1e-16), ced, cn
for i, M in enumerate((1000, 2000, 3000, 5000, 10000)):
    r = 7 + i; R, ced, cn = xl_R(M); b = 1 / mu
    xl.write(6 + i, 0, M, IN); xl.write_formula(6 + i, 1, f"=$B$5*0+Casos!$B$4*Casos!$B$5*EXP(-A{r}/Casos!$B$5)", N0, ced); xl.write_formula(6 + i, 2, f"=(1+$B$3)*B{r}", N0, (1.3) * ced)
    xl.write_formula(6 + i, 3, f"=Casos!$B$9-C{r}", N0, cn); xl.write_formula(6 + i, 4, f"=Casos!$B$4*Casos!$B$5-B{r}", N0, lam * mu - ced); xl.write_formula(6 + i, 5, f"=D{r}-E{r}", N0, cn - (lam * mu - ced))
    xl.write(6 + i, 6, R, wb.add_format({"bg_color": "#FFF2CC", "border": 1, "num_format": "0.0000000E+00"}))
    hR = lam * (b * np.expm1((R - b) * M) / (R - b) + np.exp((R - b) * M) - 1) - cn * R
    xl.write_formula(6 + i, 7, f"=Casos!$B$4*((1/Casos!$B$5)*(EXP((G{r}-1/Casos!$B$5)*A{r})-1)/(G{r}-1/Casos!$B$5)+EXP((G{r}-1/Casos!$B$5)*A{r})-1)-D{r}*G{r}", wb.add_format({"border": 1, "num_format": "0.0000E+00"}), hR)
    xl.write_formula(6 + i, 8, f"=EXP(-G{r}*$B$4)", PCT, np.exp(-R * 31000))
xl.write(13, 0, "Sin reaseguro (referencia)", TX); xl.write(13, 5, 20000, N0); xl.write(13, 6, R0, wb.add_format({"border": 1, "num_format": "0.0000000E+00"})); xl.write_formula(13, 8, "=EXP(-Casos!B10*B4)", PCT, np.exp(-R0 * 31000))
xl.write(15, 0, "Con M=2.000: margen 15.940 (frente a 20.000) y cota 0,069 % (frente a 0,570 %). ¿Compensa renunciar a ≈4.060 €/año de margen esperado?", I)

# ================================ Estres ================================
es = wb.add_worksheet("Estres"); es.set_column("A:A", 30); es.set_column("B:H", 16)
es.write("A1", "Estrés de la tarifa: capital fijado en u*(θ) y severidad que sube s %", T)
es.write("A3", "λ", TX); es.write("B3", lam, IN); es.write("A4", "μ (€)", TX); es.write("B4", mu, IN); es.write("A5", "ε", TX); es.write("B5", eps, IN)
for j, hd in enumerate(["Tarifa", "θ", "Prima c", "Capital u*", "Alza de severidad", "θ efectivo", "ψ(u*)"]): es.write(6, j, hd, H)
es.set_row(6, 32); r = 8; row = 7
for nm, t in (("Agresiva", .10), ("Prudente", .30)):
    for s in (0, .025, .05, .075, .10):
        cc = (1 + t) * lam * mu; u = uex(t); the = cc / (lam * mu * (1 + s)) - 1; ps = psi(u, the, mu * (1 + s)) if the > 0 else 1.0
        es.write(row, 0, nm, TX); es.write(row, 1, t, IN); es.write_formula(row, 2, f"=(1+B{r})*$B$3*$B$4", N0, cc); es.write_formula(row, 3, f"=(1+B{r})*$B$4/B{r}*LN(1/($B$5*(1+B{r})))", N0, u); es.write(row, 4, s, IN)
        es.write_formula(row, 5, f"=C{r}/($B$3*$B$4*(1+E{r}))-1", PCT, the); es.write_formula(row, 6, f"=IF(F{r}>0,EXP(-F{r}/((1+F{r})*$B$4*(1+E{r}))*D{r})/(1+F{r}),1)", PCT, ps); row += 1; r += 1
es.write(18, 0, "Resultado técnico esperado por € de capital (θλμ/u*): agresiva", TX); es.write_formula(18, 5, "=B8*B3*B4/D8", PCT1, .1 * lam * mu / uex(.1)); es.write(19, 0, "prudente", TX); es.write_formula(19, 5, "=B13*B3*B4/D13", PCT1, .3 * lam * mu / uex(.3))
es.write(20, 0, "Con la tarifa agresiva, un alza del 10 % de la severidad anula el margen (θ efectivo 0): la ruina es segura.", I)
wb.close(); print("xlsx ok", OUT, "semilla trayectoria", gseed)
