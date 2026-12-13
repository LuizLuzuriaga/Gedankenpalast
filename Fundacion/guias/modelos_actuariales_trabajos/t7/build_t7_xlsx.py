"""Genera t7_practica.xlsx (fórmulas vivas con valores en caché) para el Tema 7: FFT, reaseguro, ESG, rescate y estrés."""
import os, csv, numpy as np, xlsxwriter
from scipy import stats

OUT = os.environ.get("T7_OUT", "t7_practica.xlsx")
wb = xlsxwriter.Workbook(OUT)
H = wb.add_format({"bold": 1, "bg_color": "#1559A6", "font_color": "white", "border": 1, "align": "center", "valign": "vcenter", "text_wrap": 1})
T = wb.add_format({"bold": 1, "font_size": 14}); I = wb.add_format({"italic": 1, "font_color": "#57667A"})
IN = wb.add_format({"bg_color": "#FFF2CC", "border": 1, "num_format": "#,##0.######"}); REF = wb.add_format({"bg_color": "#E6EEF7", "border": 1, "italic": 1, "num_format": "#,##0.00"})
N0 = wb.add_format({"border": 1, "num_format": "#,##0"}); N2 = wb.add_format({"border": 1, "num_format": "#,##0.00"}); N4 = wb.add_format({"border": 1, "num_format": "0.0000"}); N6 = wb.add_format({"border": 1, "num_format": "0.000000"})
PCT = wb.add_format({"border": 1, "num_format": "0.00%"}); PCT3 = wb.add_format({"border": 1, "num_format": "0.000%"}); TX = wb.add_format({"border": 1}); OKF = wb.add_format({"border": 1, "align": "center", "bold": 1})
BOLD = wb.add_format({"bold": 1, "border": 1, "num_format": "#,##0", "bg_color": "#EAF2E3"})
def refp(v): return wb.add_format({"bg_color": "#E6EEF7", "border": 1, "italic": 1, "num_format": v})

# --- datos de las diapositivas / de Python (referencias) ---
VAR0, E0, SD0 = 1180050., 1080000., 38187.
curve = [(int(r["plazo"]), float(r["tipo_spot"])) for r in csv.DictReader(open("curva_eiopa.csv"))]

# ============================== P1_Reaseguro ==============================
p1 = wb.add_worksheet("P1_Reaseguro"); p1.set_column("A:A", 46); p1.set_column("B:H", 17)
p1.write("A1", "Práctica 1 · reaseguro Stop-Loss y XL sobre la cartera de Auto (FFT, Tema 3)", T); p1.write("A2", "Amarillo = entrada · azul = salida de la FFT en Python/R · Luiz Luzuriaga · MUCAF", I)
p1.write("A4", "VaR 99,5 % sin reaseguro (FFT)", TX); p1.write("B4", VAR0, IN); p1.write("A5", "Esperanza E(S) = λ·α·θ", TX); p1.write_formula("B5", "=1200*2*450", N0, E0)
p1.write("A6", "Capital sin reaseguro = VaR − E", TX); p1.write_formula("B6", "=B4-B5", N0, VAR0 - E0)
p1.write("A8", "Sensibilidad del Stop-Loss a la prioridad D", T)
for j, h in enumerate(["D (prioridad)", "VaR retenido = MIN(VaR, D)", "Reducción", "% reducción"]): p1.write(8, j, h, H)
p1.set_row(8, 32)
for i, D in enumerate((900000, 1000000, 1100000, VAR0, 1300000)):
    r = 10 + i; v = min(VAR0, D)
    p1.write(9 + i, 0, D, IN); p1.write_formula(9 + i, 1, f"=MIN($B$4,A{r})", N0, v); p1.write_formula(9 + i, 2, f"=$B$4-B{r}", N0, VAR0 - v); p1.write_formula(9 + i, 3, f"=C{r}/$B$4", PCT, (VAR0 - v) / VAR0)
p1.write("A17", "Coste-beneficio: capital VaR − E por euro de sobreprecio", T)
p1.write("A18", "Carga del reasegurador", TX); p1.write("B18", .25, IN); p1.write("A19", "Coste del capital", TX); p1.write("B19", .06, IN)
for j, h in enumerate(["Magnitud (€)", "Sin reaseguro", "Stop-Loss D=1,1 M€", "XL d=2.000 €"]): p1.write(19, j, h, H)
sl = dict(var=1100000., E=1072668.38, ced=7331.42); xl = dict(var=1131650., E=1039146.47, ced=40853.33)
rows = [("VaR 99,5 % retenido", VAR0, sl["var"], xl["var"], None), ("Esperanza retenida E(Sret)", E0, sl["E"], xl["E"], None)]
for i, (lab, a, b, c_, _) in enumerate(rows): p1.write(20 + i, 0, lab, TX); p1.write(20 + i, 1, a, REF); p1.write(20 + i, 2, b, REF); p1.write(20 + i, 3, c_, REF)
cap = [VAR0 - E0, sl["var"] - sl["E"], xl["var"] - xl["E"]]
p1.write(22, 0, "Capital = VaR − E", TX)
for j, col in enumerate("BCD"): p1.write_formula(22, 1 + j, f"={col}21-{col}22", N0, cap[j])
p1.write(23, 0, "Capital liberado", TX); p1.write_formula(23, 2, "=$B$23-C23", N0, cap[0] - cap[1]); p1.write_formula(23, 3, "=$B$23-D23", N0, cap[0] - cap[2])
p1.write(24, 0, "Esperanza cedida", TX); p1.write_formula(24, 2, "=$B$22-C22", N0, E0 - sl["E"]); p1.write_formula(24, 3, "=$B$22-D22", N0, E0 - xl["E"])
p1.write(25, 0, "Sobreprecio = carga × cedida", TX)
for col, ced in (("C", E0 - sl["E"]), ("D", E0 - xl["E"])): p1.write_formula(25, "ABCD".index(col), f"=$B$18*{col}25", N0, .25 * ced)
p1.write(26, 0, "Ahorro del coste del capital (6 %)", TX)
for col, i_ in (("C", 1), ("D", 2)): p1.write_formula(26, "ABCD".index(col), f"=$B$19*{col}24", N0, .06 * (cap[0] - cap[i_]))
p1.write(27, 0, "Ahorro − sobreprecio", TX)
for col, i_ in (("C", 1), ("D", 2)): p1.write_formula(27, "ABCD".index(col), f"={col}27-{col}26", N0, .06 * (cap[0] - cap[i_]) - .25 * (E0 - (sl["E"] if i_ == 1 else xl["E"])))
p1.write(28, 0, "Capital liberado por € de sobreprecio", TX)
for col, i_ in (("C", 1), ("D", 2)): p1.write_formula(28, "ABCD".index(col), f"={col}24/{col}26", N2, (cap[0] - cap[i_]) / (.25 * (E0 - (sl["E"] if i_ == 1 else xl["E"]))))
p1.write(30, 0, "XL con distintas prioridades d (FFT)", T)
for j, h in enumerate(["d (€)", "VaR retenido", "E cedida", "Capital liberado", "Sobreprecio", "Liberado por €", "Ahorro − sobreprecio"]): p1.write(31, j, h, H)
p1.set_row(31, 32)
xld = [(500, 568000, 552942.59, 59107.41), (1000, 901450, 247012.20, 31587.80), (1500, 1061500, 102708.07, 15841.93), (2000, 1131650, 40853.33, 7546.67), (3000, 1172600, 5953.57, 1496.43), (5000, 1179900, 105.77, 44.23)]
for i, (d, v, ced, lib) in enumerate(xld):
    r = 33 + i; p1.write(32 + i, 0, d, IN); p1.write(32 + i, 1, v, REF); p1.write(32 + i, 2, ced, REF); p1.write(32 + i, 3, lib, REF)
    p1.write_formula(32 + i, 4, f"=$B$18*C{r}", N0, .25 * ced); p1.write_formula(32 + i, 5, f"=D{r}/E{r}", N2, lib / (.25 * ced)); p1.write_formula(32 + i, 6, f"=$B$19*D{r}-E{r}", N0, .06 * lib - .25 * ced)
p1.write(39, 0, "Un XL con prioridad baja libera capital pero cede mucha esperanza: solo se «paga solo» (liberado/€ > 1) con prioridades altas, que apenas protegen.", I)
ch = wb.add_chart({"type": "column"}); ch.add_series({"name": "VaR 99,5 % retenido", "categories": ["P1_Reaseguro", 19, 1, 19, 3], "values": ["P1_Reaseguro", 20, 1, 20, 3], "fill": {"color": "#1559A6"}})
ch.set_title({"name": "VaR retenido: sin reaseguro, Stop-Loss y XL"}); ch.set_y_axis({"min": 1000000}); ch.set_size({"width": 480, "height": 280}); p1.insert_chart("I4", ch)

# ============================== Aliasing y heterogénea ==============================
al = wb.add_worksheet("Aliasing"); al.set_column("A:A", 14); al.set_column("B:H", 15)
al.write("A1", "Aliasing: el VaR 99,5 % por FFT según la malla (m, h)", T); al.write("A2", "La FFT enrolla la masa por encima de m·h. Regla: m·h ≥ 1,3 × VaR.", I)
for j, h in enumerate(["h (€)", "m", "m·h (M€)", "VaR 99,5 % (FFT)", "Error", "m·h / VaR", "¿m·h ≥ 1,3·VaR?"]): al.write(3, j, h, H)
al.set_row(3, 32)
for i, (h, m, v) in enumerate(((50, 8192, 360650), (50, 16384, 360850), (50, 32768, 1180050), (50, 65536, 1180050), (25, 32768, 360850), (100, 16384, 1180100), (200, 8192, 1180200), (400, 4096, 1180000))):
    r = 5 + i; al.write(4 + i, 0, h, IN); al.write(4 + i, 1, m, IN); al.write_formula(4 + i, 2, f"=A{r}*B{r}/1000000", N4, h * m / 1e6); al.write(4 + i, 3, v, REF)
    al.write_formula(4 + i, 4, f"=D{r}/$B$15-1", PCT, v / VAR0 - 1); al.write_formula(4 + i, 5, f"=A{r}*B{r}/$B$15", N2, h * m / VAR0); al.write_formula(4 + i, 6, f'=IF(A{r}*B{r}>=1.3*$B$15,"Sí","No")', OKF, "Sí" if h * m >= 1.3 * VAR0 else "No")
al.write("A15", "VaR de referencia", TX); al.write("B15", VAR0, IN)
al.write("A17", "Subdesbordamiento de Panjer: g₀ = exp(−λ)", T)
for j, l in enumerate((500, 700, 745, 800, 1200)): al.write(17, j, l, IN); al.write_formula(18, j, f"=EXP(-{'ABCDE'[j]}18)", wb.add_format({"border": 1, "num_format": "0.00E+00"}), float(np.exp(-l)))
al.write("A20", "(En doble precisión exp(−745) ≈ 5·10⁻³²⁴ y exp(−1200) = 0: la recursión arranca en 0. Excel muestra 0 a partir de ≈ −709.)", I)
al.write("A22", "Cartera heterogénea (modelo individual): momentos exactos y Normal", T)
for j, h in enumerate(["Segmento", "Pólizas n", "q anual", "Capital (k€)"]): al.write(22, j, h, H)
segs = [("A", 4000, .001, 50), ("B", 3000, .002, 100), ("C", 1500, .004, 200), ("D", 500, .010, 500)]
for i, (s, n, q, c) in enumerate(segs): al.write(23 + i, 0, s, TX); al.write(23 + i, 1, n, IN); al.write(23 + i, 2, q, IN); al.write(23 + i, 3, c, IN)
mu = sum(n * q * c for _, n, q, c in segs); sd = np.sqrt(sum(n * q * (1 - q) * c * c for _, n, q, c in segs))
al.write("A28", "E(S) = Σ n q c (k€)", TX); al.write_formula("B28", "=SUMPRODUCT(B24:B27,C24:C27,D24:D27)", N2, mu)
al.write("A29", "σ = √Σ n q (1−q) c² (k€)", TX); al.write_formula("B29", "=SQRT(SUMPRODUCT(B24:B27,C24:C27,1-C24:C27,D24:D27,D24:D27))", N2, sd)
al.write("A30", "VaR Normal 99,5 %", TX); al.write_formula("B30", "=B28+NORM.S.INV(0.995)*B29", N0, mu + stats.norm.ppf(.995) * sd)
al.write("A31", "VaR por FFT (m=2¹⁴, h=50 k€)", TX); al.write("B31", 8100, REF); al.write("A32", "La Normal subestima", TX); al.write_formula("B32", "=B30/B31-1", PCT, (mu + stats.norm.ppf(.995) * sd) / 8100 - 1)
al.write("A33", "TVaR 99,5 % (FFT) · asimetría", TX); al.write("B33", 8588, REF); al.write("C33", .34, REF)
ch = wb.add_chart({"type": "column"}); ch.add_series({"name": "VaR por FFT", "categories": "=Aliasing!$C$5:$C$12", "values": "=Aliasing!$D$5:$D$12", "fill": {"color": "#1559A6"}}); ch.set_title({"name": "VaR según m·h (M€)"}); ch.set_size({"width": 480, "height": 280}); al.insert_chart("I3", ch)

# ============================== P2_Vasicek ==============================
p2 = wb.add_worksheet("P2_Vasicek"); p2.set_column("A:A", 36); p2.set_column("B:I", 15)
p2.write("A1", "Práctica 2 · Vasicek bajo Q y bajo P: calibración y curva", T); p2.write("A2", "La curva se reconstruye con Nelson–Siegel (los datos de EIOPA no se entregaron). Spot continuo no necesario: P(0,T)=(1+s)^−T.", I)
for i, (lab, v) in enumerate([("r₀ (tipo corto)", .025), ("a (reversión)", .15), ("σ", .01), ("λ (precio de mercado del riesgo)", .10)]): p2.write(3 + i, 0, lab, TX); p2.write(3 + i, 1, v, IN)
P = [(1 + s) ** (-t) for t, s in curve]; finf = np.log(P[28] / P[29]); bQ = finf + .01 ** 2 / (2 * .15 ** 2); bP = bQ - .1 * .01 / .15
p2.write("A8", "f∞ = ln[P(0,29)/P(0,30)]", TX); p2.write_formula("B8", "=LN(E13/E14)", N6, finf)   # fila de plazo 29 y 30 en la tabla (E): ver abajo
p2.write("A9", "b_Q = f∞ + σ²/(2a²)", TX); p2.write_formula("B9", "=B8+B6^2/(2*B5^2)", N6, bQ)
p2.write("A10", "Ajuste de convexidad σ²/(2a²)", TX); p2.write_formula("B10", "=B6^2/(2*B5^2)", N6, .01 ** 2 / (2 * .15 ** 2))
p2.write("A11", "b_P = b_Q − λσ/a", TX); p2.write_formula("B11", "=B9-B7*B6/B5", N6, bP)
# tabla de la curva (empieza en la fila 13 de cabecera: ajustamos referencias)
for j, h in enumerate(["plazo T", "spot s(T) (CSV)", "P(0,T) mercado", "B(T)=(1−e^−aT)/a", "P(0,T) Vasicek", "Vasicek/mercado − 1"]): p2.write(12, j + 3 if False else j, h, H)
p2.set_row(12, 32)
for i, (t, s) in enumerate(curve):
    r = 14 + i; B = (1 - np.exp(-.15 * t)) / .15; pv = np.exp((B - t) * (bQ - .01 ** 2 / (2 * .15 ** 2)) - .01 ** 2 * B ** 2 / (4 * .15) - B * .025)
    p2.write(13 + i, 0, t, N0); p2.write(13 + i, 1, s, IN); p2.write_formula(13 + i, 2, f"=(1+B{r})^(-A{r})", N6, P[i]); p2.write_formula(13 + i, 3, f"=(1-EXP(-$B$5*A{r}))/$B$5", N6, B)
    p2.write_formula(13 + i, 4, f"=EXP((D{r}-A{r})*($B$9-$B$6^2/(2*$B$5^2))-$B$6^2*D{r}^2/(4*$B$5)-D{r}*$B$4)", N6, pv); p2.write_formula(13 + i, 5, f"=E{r}/C{r}-1", PCT, pv / P[i] - 1)
# la fórmula de f∞ debe referirse a las filas de plazo 29 y 30 (filas 42 y 43 de la hoja)
p2.write_formula("B8", "=LN(C42/C43)", N6, finf)
p2.write("H4", "Caso de calibración (diapositivas)", T)
p2.write("H5", "f∞", TX); p2.write("I5", .035, IN); p2.write("H6", "b = f∞ + σ²/(2a²)", TX); p2.write_formula("I6", "=I5+B6^2/(2*B5^2)", N6, .035 + .01 ** 2 / (2 * .15 ** 2)); p2.write("H7", "Ajuste de convexidad (pp)", TX); p2.write_formula("I7", "=(I6-I5)*100", N4, .01 ** 2 / (2 * .15 ** 2) * 100)
p2.write("H9", "Tipo esperado bajo Q y P (Euler mensual)", T)
for j, h in enumerate(["Horizonte (años)", "E[r] RN", "E[r] RW", "Diferencia (pp)"]): p2.write(9, 7 + j - 0, h, H)
for i, t in enumerate((1, 5, 10)):
    r = 11 + i; k = 12 * t; eq = bQ + (.025 - bQ) * (1 - .15 / 12) ** k; ep = bP + (.025 - bP) * (1 - .15 / 12) ** k
    p2.write(10 + i, 7, t, N0); p2.write_formula(10 + i, 8, f"=$B$9+($B$4-$B$9)*(1-$B$5/12)^(12*H{r})", PCT, eq); p2.write_formula(10 + i, 9, f"=$B$11+($B$4-$B$11)*(1-$B$5/12)^(12*H{r})", PCT, ep); p2.write_formula(10 + i, 10, f"=(J{r}-I{r})*100", N4, (ep - eq) * 100)
p2.write("H15", "Test de martingala (R, 1.000 trayectorias RN)", T)
for j, h in enumerate(["Plazo", "Mercado", "Vasicek cerrada", "DF medio simulado", "MC − mercado"]): p2.write(15, 7 + j, h, H)
for i, (t, dfm) in enumerate(((1, .9745), (5, .8689), (10, .7384))):
    r = 17 + i; p2.write(16 + i, 7, t, N0); p2.write_formula(16 + i, 8, f"=INDEX($C$14:$C$43,H{r})", N4, P[t - 1]); p2.write_formula(16 + i, 9, f"=INDEX($E$14:$E$43,H{r})", N4, float(np.exp((((1 - np.exp(-.15 * t)) / .15) - t) * (bQ - .01 ** 2 / (2 * .15 ** 2)) - .01 ** 2 * ((1 - np.exp(-.15 * t)) / .15) ** 2 / (4 * .15) - ((1 - np.exp(-.15 * t)) / .15) * .025)))
    p2.write(16 + i, 10, dfm, REF); p2.write_formula(16 + i, 11, f"=K{r}/I{r}-1", PCT, dfm / P[t - 1] - 1)
p2.write("H21", "Efecto embudo (R): tipo corto % por percentil", T)
for j, h in enumerate(["", "1 a", "3 a", "5 a", "7 a", "10 a"]): p2.write(21, 7 + j, h, H)
for i, (nm, vals) in enumerate((("p5", (1.01, .50, .45, .47, .53)), ("mediana", (2.68, 2.87, 3.15, 3.35, 3.53)), ("p95", (4.28, 5.18, 5.90, 6.27, 6.42)))):
    p2.write(22 + i, 7, nm, TX)
    for j, v in enumerate(vals): p2.write(22 + i, 8 + j, v / 100, refp("0.00%"))
ch = wb.add_chart({"type": "line"}); ch.add_series({"name": "Mercado", "categories": "=P2_Vasicek!$A$14:$A$43", "values": "=P2_Vasicek!$C$14:$C$43", "line": {"color": "#222222"}})
ch.add_series({"name": "Vasicek", "categories": "=P2_Vasicek!$A$14:$A$43", "values": "=P2_Vasicek!$E$14:$E$43", "line": {"color": "#B03A2E", "dash_type": "dash"}}); ch.set_title({"name": "P(0,T): mercado frente a Vasicek"}); ch.set_size({"width": 500, "height": 290}); p2.insert_chart("N4", ch)

# ============================== P3_Rescate ==============================
p3 = wb.add_worksheet("P3_Rescate"); p3.set_column("A:A", 32); p3.set_column("B:N", 13)
p3.write("A1", "Práctica 3 · póliza con rescate dinámico sobre la trayectoria media RN (versión determinista)", T)
par = [("N₀ (pólizas)", 10000), ("Prima única (€)", 10000), ("g (tipo garantizado)", .02), ("q_base", .03), ("k", 3), ("m (inercia)", .005), ("q_max", .40)]
for i, (lab, v) in enumerate(par): p3.write(3 + i, 0, lab, TX); p3.write(3 + i, 1, v, IN)
p3.write("A12", "r̄_t = E[r_t] bajo Q (Euler mensual)", I)
for j, h in enumerate(["Año t", "r̄_t", "P(0,t)", "q dinámica", "q estática", "Valor cuenta VC_t", "Vivas dinámico", "Pago desc. dinámico (M€)", "Vivas estático", "Pago desc. estático (M€)"]): p3.write(12, 3 + j, h, H)
p3.set_row(12, 45)
vd = 10000.; ve = 10000.; BD = BE = 0.
for t in range(1, 11):
    r = 14 + t - 1; rt = bQ + (.025 - bQ) * (1 - .15 / 12) ** (12 * t); qd = min(.03 + 3 * max(rt - .02 - .005, 0), .40); vc = 10000 * 1.02 ** t; Pt = P[t - 1]
    p3.write(13 + t - 1, 3, t, N0); p3.write_formula(13 + t - 1, 4, f"=P2_Vasicek!$B$9+(P2_Vasicek!$B$4-P2_Vasicek!$B$9)*(1-P2_Vasicek!$B$5/12)^(12*D{r})", PCT, rt)
    p3.write_formula(13 + t - 1, 5, f"=INDEX(P2_Vasicek!$C$14:$C$43,D{r})", N4, Pt); p3.write_formula(13 + t - 1, 6, f"=MIN($B$7+$B$8*MAX(E{r}-$B$6-$B$9,0),$B$10)", PCT, qd); p3.write_formula(13 + t - 1, 7, "=$B$7", PCT, .03)
    p3.write_formula(13 + t - 1, 8, f"=$B$5*(1+$B$6)^D{r}", N0, vc)
    p3.write_formula(13 + t - 1, 9, "=$B$4" if t == 1 else f"=J{r-1}*(1-G{r-1})", N2, vd); pd_ = vd * qd * vc * Pt / 1e6; p3.write_formula(13 + t - 1, 10, f"=J{r}*G{r}*I{r}*F{r}/1000000", N4, pd_)
    p3.write_formula(13 + t - 1, 11, "=$B$4" if t == 1 else f"=L{r-1}*(1-H{r-1})", N2, ve); pe_ = ve * .03 * vc * Pt / 1e6; p3.write_formula(13 + t - 1, 12, f"=L{r}*H{r}*I{r}*F{r}/1000000", N4, pe_)
    BD += pd_; BE += pe_; vd *= (1 - qd); ve *= (1 - .03)
p3.write(23, 3, "Venc.", TX); p3.write_formula(23, 9, "=J23*(1-G23)", N2, vd); p3.write_formula(23, 10, "=J24*I23*F23/1000000", N4, vd * 10000 * 1.02 ** 10 * P[9] / 1e6); p3.write_formula(23, 11, "=L23*(1-H23)", N2, ve); p3.write_formula(23, 12, "=L24*I23*F23/1000000", N4, ve * 10000 * 1.02 ** 10 * P[9] / 1e6)
BD += vd * 10000 * 1.02 ** 10 * P[9] / 1e6; BE += ve * 10000 * 1.02 ** 10 * P[9] / 1e6
p3.write(24, 3, "BEL (M€)", TX); p3.write_formula(24, 10, "=SUM(K14:K24)", N2, BD); p3.write_formula(24, 12, "=SUM(M14:M24)", N2, BE)
p3.write("A27", "Resultados estocásticos (R, 10.000 escenarios RN)", T)
for j, h in enumerate(["Modelo", "BEL (M€)", "q medio", "Diferencia"]): p3.write(27, j, h, H)
st = [("Estático (q=q_base)", 91.43, .03), ("Estático con el mismo q medio", 92.59, .0598), ("Dinámico (con opción)", 93.10, .0598)]
for i, (nm, b, q) in enumerate(st):
    r = 29 + i; p3.write(28 + i, 0, nm, TX); p3.write(28 + i, 1, b, REF); p3.write(28 + i, 2, q, refp("0.00%"))
    if i: p3.write_formula(28 + i, 3, f"=B{r}-B{r-1}", N2, b - st[i - 1][1])
p3.write("A33", "Opción total (dinámico − estático)", TX); p3.write_formula("B33", "=B31-B29", N2, 93.10 - 91.43); p3.write("A34", "Opción / BEL", TX); p3.write_formula("B34", "=B33/B31", PCT, (93.10 - 91.43) / 93.10)
p3.write("A35", "El BEL de la trayectoria media es menor que el estocástico: valor no lineal en los tipos (convexidad).", I)

# ============================== Estres ==============================
es = wb.add_worksheet("Estres"); es.set_column("A:A", 36); es.set_column("B:H", 16)
es.write("A1", "Test de estrés: siniestralidad (FFT), tipos y rescates (BEL) y reverse stress", T)
for j, h in enumerate(["Escenario", "VaR bruto", "Δ VaR", "Capital VaR−E", "VaR con Stop-Loss", "VaR con XL"]): es.write(2, j, h, H)
sc = [("Base", 1180050, 100050.2, 1100000, 1131650), ("Severidad +10 % (θ=495)", 1298050, 110050.2, 1100000, 1224050), ("Frecuencia +10 % (λ=1.320)", 1292850, 104850.2, 1100000, 1240000), ("Severidad y frecuencia +10 %", 1422150, 115350.2, 1100000, 1341300)]
for i, (nm, v, c, s_, x_) in enumerate(sc):
    r = 4 + i; es.write(3 + i, 0, nm, TX); es.write(3 + i, 1, v, REF); es.write_formula(3 + i, 2, f"=B{r}/$B$4-1", PCT, v / 1180050 - 1); es.write(3 + i, 3, c, REF); es.write(3 + i, 4, s_, REF); es.write(3 + i, 5, x_, REF)
es.write("A10", "Estrés de Vida: Δ BEL frente a la base", T); es.write("A11", "BEL base (M€)", TX); es.write("B11", 93.11, REF)
for j, h in enumerate(["Choque", "Δ BEL (M€)", "Δ %"]): es.write(11, j, h, H)
ch_ = [("Tipos −100 pb", 7.25), ("Tipos +100 pb", -5.52), ("Lapse ×1,5", 1.08), ("Lapse ×0,5", -1.35), ("Rescate masivo 40 % (año 1)", 2.52)]
for i, (nm, v) in enumerate(ch_): r = 13 + i; es.write(12 + i, 0, nm, TX); es.write(12 + i, 1, v, REF); es.write_formula(12 + i, 2, f"=B{r}/$B$11", PCT, v / 93.11)
es.write("A19", "SCR de rescate = MAX(lapse×1,5; lapse×0,5; masivo; 0)", TX); es.write_formula("B19", "=MAX(B15,B16,B17,0)", N2, 2.52)
es.write("A21", "Reverse stress: Δ BEL (%) según el desplazamiento de la curva", T)
for j, h in enumerate(["Desplazamiento (pb)", "Δ BEL %"]): es.write(21, j, h, H)
rv = [(-200, 17.16), (-150, 12.29), (-125, 9.99), (-100, 7.78), (-50, 3.67), (0, 0.0), (50, -3.2), (100, -5.93)]
for i, (d, v) in enumerate(rv): es.write(22 + i, 0, d, IN); es.write(22 + i, 1, v / 100, refp("0.00%"))
lo, hi = -150, -100; xr = lo + (10 - 12.29) * (hi - lo) / (7.78 - 12.29)
es.write("A32", "Desplazamiento que eleva el BEL un 10 % (interpolación)", TX); es.write_formula("B32", "=A24+(0.1-B24)*(A26-A24)/(B26-B24)", N2, xr)
es.write("A33", "Tipo corto correspondiente (%)", TX); es.write_formula("B33", "=(P2_Vasicek!B4*10000+B32)/100", N2, (250 + xr) / 100)
ch = wb.add_chart({"type": "scatter", "subtype": "straight_with_markers"}); ch.add_series({"name": "Δ BEL %", "categories": "=Estres!$A$23:$A$30", "values": "=Estres!$B$23:$B$30", "line": {"color": "#1559A6"}})
ch.set_title({"name": "Reverse stress: ΔBEL según desplazamiento"}); ch.set_size({"width": 480, "height": 280}); es.insert_chart("H3", ch)
wb.close(); print("xlsx ok", OUT)
