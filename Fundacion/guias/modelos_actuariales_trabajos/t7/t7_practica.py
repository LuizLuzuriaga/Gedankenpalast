# %% [markdown]
# # Tema 7 · Convolución avanzada, ESG y test de estrés — Ejercicio práctico (Python)
# **Luiz Luzuriaga** · Máster en Ciencias Actuariales y Financieras · Matemática Actuarial de la Estabilidad y Solvencia
#
# Contenido: (A) FFT de la cartera de Auto del Tema 3: aliasing, subdesbordamiento de Panjer y cartera heterogénea, (B) reaseguro Stop-Loss y Excess of Loss: VaR, capital VaR−E y coste-beneficio,
# (C) ESG: calibración de Vasicek bajo Q y bajo P, curva de tipos, simulación, martingala, efecto embudo y Hull-White, (D) opción de rescate dinámico y BEL con 10.000 escenarios,
# (E) test de estrés (siniestralidad, tipos y rescates) y reverse stress, (F) apoyo a las respuestas: contraparte del reasegurador, riesgo de modelo (σ) y tipos negativos.
# **Nota sobre los datos:** `curva_eiopa.csv` no se entregó con las diapositivas; se **reconstruye** con una curva de Nelson–Siegel ajustada a los datos publicados
# (tipo a 1 año 2,5 %; P(0,5)=0,8569; P(0,10)=0,7171; forward 29→30 de 3,5 %). Los resultados de la simulación dependen solo de $r_0$, $a$, $\sigma$ y $b_Q$ (que usa el forward largo), por lo que no cambian.

# %%
import numpy as np, pandas as pd, matplotlib.pyplot as plt
from scipy import stats, optimize
plt.rcParams.update({"figure.dpi": 110, "axes.grid": True, "grid.alpha": .25, "font.size": 9})
lam, alpha, theta = 1200, 2.0, 450.0

def fft_agregada(h, m, lam, scale=theta, d=None):
    x = np.arange(m) * h; fx = np.diff(np.r_[0, stats.gamma.cdf(x + h / 2, a=alpha, scale=scale)])     # severidad discretizada
    if d is not None:                                                                                   # XL: severidad min(X, d)
        i = int(np.searchsorted(x, d)); fx[i] = fx[i:].sum(); fx[i + 1:] = 0
    g = np.real(np.fft.ifft(np.exp(lam * (np.fft.fft(fx) - 1))))                                        # núcleo del Tema 3
    return x, g, np.cumsum(g)
def resumen(r, p=.995):
    x, g, F = r; VaR = x[np.argmax(F >= p)]; mu = (x * g).sum(); sd = np.sqrt((x ** 2 * g).sum() - mu ** 2); sel = x >= VaR
    return dict(VaR=VaR, media=mu, sd=sd, TVaR=(x * g)[sel].sum() / g[sel].sum())

# %% [markdown]
# ## (A) FFT en la cola: caso base, aliasing, subdesbordamiento de Panjer y cartera heterogénea

# %%
base = fft_agregada(50, 32768, lam); rb = resumen(base)
mu_ex = lam * alpha * theta; sd_ex = np.sqrt(lam * alpha * (alpha + 1) * theta ** 2)
print("Caso base (m=32.768, h=50 €, m·h = 1,64 M€):", {k: round(v) for k, v in rb.items()})
print(f"momentos exactos: E = {mu_ex:,.0f}  sd = {sd_ex:,.0f};  Normal: VaR 99,5 % = {mu_ex + stats.norm.ppf(.995)*sd_ex:,.0f}  (dif. FFT {rb['VaR']-(mu_ex + stats.norm.ppf(.995)*sd_ex):+,.0f} €)")
print("\nExperimento de aliasing: VaR 99,5 % por FFT según la malla")
rows = []
for h, m in ((50, 8192), (50, 16384), (50, 32768), (50, 65536), (25, 32768), (100, 16384), (200, 8192), (400, 4096)):
    v = resumen(fft_agregada(h, m, lam))["VaR"]; rows.append((h, m, h * m / 1e6, v, 100 * (v / rb["VaR"] - 1)))
print(pd.DataFrame(rows, columns=["h", "m", "m·h (M€)", "VaR", "error %"]).round(3).to_string(index=False))
print(f"regla: m·h ≥ 1,3×VaR = {1.3*rb['VaR']/1e6:.2f} M€;  con m·h = 0,82 M€ el VaR cae a {resumen(fft_agregada(50,16384,lam))['VaR']:,.0f} (−69 %)")
print("\nSubdesbordamiento de la recursión de Panjer: g0 = exp(−λ):  exp(−745) =", np.exp(-745.), "  exp(−1200) =", np.exp(-1200.), "(con doble precisión vale 0)")

# %%
def panjer_poisson(l, fx):
    g = np.zeros(len(fx)); g[0] = np.exp(-l * (1 - fx[0])); k = np.arange(len(fx))
    for s in range(1, len(fx)): g[s] = l / s * np.dot(k[1:s + 1] * fx[1:s + 1], g[s - 1::-1][:s])
    return g
import time
h_, m_ = 50, 32768; x = np.arange(m_) * h_; fx = np.diff(np.r_[0, stats.gamma.cdf(x + h_ / 2, a=alpha, scale=theta)])
t0 = time.time(); k_ = 128; g_k = panjer_poisson(lam / k_, fx)                                   # Panjer con λ/k, k = 2^7 = 128 → g0 = e^(−9,4) ≈ 8,6·10⁻⁵
gS = np.real(np.fft.ifft(np.fft.fft(g_k) ** k_)); FS = np.cumsum(gS); t1 = time.time() - t0
print(f"Panjer con λ/k (k={k_}) y FFT de los {k_} bloques: VaR 99,5 % = {x[np.argmax(FS >= .995)]:,.0f}  (g0 = {np.exp(-lam/k_):.2e}; tiempo {t1:.1f} s)")
t0 = time.time(); resumen(fft_agregada(50, 32768, lam)); print(f"FFT directa: {time.time()-t0:.3f} s")
print("Panjer directo con λ=1200: g0 =", np.exp(-1200 * (1 - fx[0])), "→ toda la malla vale 0 (masa total 0)")
# Puente con el Tema 3
r10 = resumen(fft_agregada(10, 2 ** 18, lam)); print(f"\nTema 3 (h=10, m=2^18): VaR = {r10['VaR']:,.0f} · esta sesión (h=50) = {rb['VaR']:,.0f} · diferencia {rb['VaR']-r10['VaR']:+,.0f} € ({(rb['VaR']/r10['VaR']-1)*1e2:+.4f} %)")

# %%
# Cartera heterogénea (modelo individual): ĝ(r) = Π_j (1 − q_j + q_j z^c_j)^n_j
seg = pd.DataFrame({"segmento": list("ABCD"), "n": [4000, 3000, 1500, 500], "q": [.001, .002, .004, .010], "c": [50, 100, 200, 500]})   # capital en k€
hk, mk = 50, 2 ** 14; r = np.arange(mk); z = np.exp(-2j * np.pi * r / mk); gh = np.ones(mk, complex)
for _, s in seg.iterrows(): gh *= (1 - s.q + s.q * z ** (s.c / hk)) ** s.n
g_h = np.real(np.fft.ifft(gh)); xh = np.arange(mk) * hk; Fh = np.cumsum(g_h); mu_h = (xh * g_h).sum(); sd_h = np.sqrt((xh ** 2 * g_h).sum() - mu_h ** 2)
mu_e = (seg.n * seg.q * seg.c).sum(); sd_e = np.sqrt((seg.n * seg.q * (1 - seg.q) * seg.c ** 2).sum()); VaRh = xh[np.argmax(Fh >= .995)]; sel = xh >= VaRh
skew = ((xh - mu_h) ** 3 * g_h).sum() / sd_h ** 3
print("Cartera heterogénea (capital en k€):"); print(seg.to_string(index=False))
print(f"FFT: E = {mu_h:,.0f} (exacta {mu_e:,.0f})  σ = {sd_h:,.1f} (exacta {sd_e:,.1f})  VaR 99,5 % = {VaRh:,.0f}  TVaR = {(xh*g_h)[sel].sum()/g_h[sel].sum():,.0f}  asimetría = {skew:.2f}")
print(f"Normal: VaR = {mu_e + stats.norm.ppf(.995)*sd_e:,.0f}  → la Normal subestima {(mu_e+stats.norm.ppf(.995)*sd_e)/VaRh-1:+.1%} (diapositiva: −4,9 %)")

# %% [markdown]
# ## (B) Reaseguro Stop-Loss y Excess of Loss
# Stop-Loss: $S_{ret}=\min(S,D)$, $\mathrm{VaR}_p(S_{ret})=\min(\mathrm{VaR}_p(S),D)$. XL: severidad $\min(X,d)$ y distribución retenida recalculada con la FFT. Capital = $\mathrm{VaR}-E$ de lo retenido; carga del reasegurador 25 %, coste del capital 6 %.

# %%
x, g, F = base; D = 1.1e6; d = 2000
E_ced_SL = (np.maximum(x - D, 0) * g).sum(); cap_sin = rb["VaR"] - rb["media"]; E_ret_SL = rb["media"] - E_ced_SL; cap_SL = min(rb["VaR"], D) - E_ret_SL
rx = resumen(fft_agregada(50, 32768, lam, d=d)); E_ced_XL = rb["media"] - rx["media"]; cap_XL = rx["VaR"] - rx["media"]
print(f"Stop-Loss D = 1,1 M€: VaR retenido = {min(rb['VaR'], D):,.0f} ({min(rb['VaR'],D)/rb['VaR']-1:+.2%});  E_ced = E[(S−D)+] = {E_ced_SL:,.0f};  E ret = {E_ret_SL:,.0f};  capital = {cap_SL:,.0f}")
print(f"XL d = 2.000 €: VaR retenido = {rx['VaR']:,.0f} ({rx['VaR']/rb['VaR']-1:+.2%});  E ret = {rx['media']:,.0f};  sd = {rx['sd']:,.0f};  TVaR = {rx['TVaR']:,.0f} ({rx['TVaR']/rb['TVaR']-1:+.1%});  capital = {cap_XL:,.0f}")
sx = lambda d_: stats.gamma.expect(lambda t: np.minimum(t, d_), args=(alpha,), scale=theta)
print(f"momentos de la severidad retenida: E(Xret) = {sx(d):,.2f}  Var(Xret) = {stats.gamma.expect(lambda t: np.minimum(t,d)**2, args=(alpha,), scale=theta)-sx(d)**2:,.0f}")
carga, ck = .25, .06
tab = pd.DataFrame({"Sin reaseguro": [rb["VaR"], rb["media"], cap_sin, np.nan, np.nan, np.nan, np.nan, np.nan, np.nan],
                    "Stop-Loss D=1,1M": [min(rb["VaR"], D), E_ret_SL, cap_SL, cap_sin - cap_SL, E_ced_SL, carga * E_ced_SL, ck * (cap_sin - cap_SL), ck * (cap_sin - cap_SL) - carga * E_ced_SL, (cap_sin - cap_SL) / (carga * E_ced_SL)],
                    "XL d=2.000": [rx["VaR"], rx["media"], cap_XL, cap_sin - cap_XL, E_ced_XL, carga * E_ced_XL, ck * (cap_sin - cap_XL), ck * (cap_sin - cap_XL) - carga * E_ced_XL, (cap_sin - cap_XL) / (carga * E_ced_XL)]},
                   index=["VaR 99,5 % retenido", "Esperanza retenida", "Capital VaR−E", "Capital liberado", "Esperanza cedida", "Sobreprecio (25 %)", "Ahorro coste capital (6 %)", "Ahorro − sobreprecio", "Capital liberado por € de sobreprecio"])
print("\nCoste-beneficio:"); print(tab.round(2).to_string())
print("\nSensibilidad del Stop-Loss a la prioridad D:")
print(pd.DataFrame({"D": [9e5, 1e6, 1.1e6, rb["VaR"], 1.3e6], "VaR_ret": [min(rb["VaR"], v) for v in (9e5, 1e6, 1.1e6, rb["VaR"], 1.3e6)]}).assign(reduccion=lambda t: rb["VaR"] - t.VaR_ret, pct=lambda t: 100 * (rb["VaR"] - t.VaR_ret) / rb["VaR"]).round(2).to_string(index=False))

# %%
# XL con distintas prioridades d: ¿cuánto capital libera y a qué precio?
rows = []
for d_ in (500, 1000, 1500, 2000, 3000, 5000):
    r_ = resumen(fft_agregada(50, 32768, lam, d=d_)); ced = rb["media"] - r_["media"]; lib = cap_sin - (r_["VaR"] - r_["media"])
    rows.append((d_, r_["VaR"], 100 * (r_["VaR"] / rb["VaR"] - 1), ced, lib, carga * ced, lib / (carga * ced), ck * lib - carga * ced))
print(pd.DataFrame(rows, columns=["d", "VaR_ret", "ΔVaR %", "E cedida", "capital liberado", "sobreprecio", "liberado/€", "ahorro−sobreprecio"]).round(2).to_string(index=False))
# Contraparte: probabilidad de que el reasegurador falle en el escenario de estrés (wrong-way risk), Stop-Loss D = 1,1 M€
print("\nStop-Loss con riesgo de contraparte: VaR retenido si el reasegurador falla con prob. p_s cuando S > D (riesgo de camino equivocado)")
FS = F; xs = x
for ps in (0, .05, .10, .25, .50, 1.0):
    if ps == 0: v = D
    else:
        q = 1 - .005 / ps; v = max(D, xs[np.argmax(FS >= q)]) if q > 0 else D
    print(f"   p_s = {ps:>5.0%}:  VaR 99,5 % retenido = {v:>12,.0f} €   capital = {v-E_ret_SL:>10,.0f} €   (capital liberado {cap_sin-(v-E_ret_SL):>9,.0f} €)")
# transferencia genuina con D por encima del VaR
for D2 in (1.3e6, 1.5e6):
    Ec = (np.maximum(x - D2, 0) * g).sum(); P_ = max(g[x > D2].sum(), 0.0); Ec = max(Ec, 0.0); print(f"D = {D2:,.0f} (> VaR): P(S>D) = {P_:.2e}  E cedida = {Ec:,.2f} €  VaR retenido = {min(rb['VaR'], D2):,.0f} (sin recorte del VaR 99,5 %)")
# efecto de la malla sobre el VaR retenido del XL
print("\nXL d=2.000: VaR retenido según (m, h):", {f"h={h_},m·h={h_*m_/1e6:.2f}M": resumen(fft_agregada(h_, m_, lam, d=2000))["VaR"] for h_, m_ in ((50, 32768), (50, 16384), (50, 8192), (100, 16384), (200, 8192), (400, 4096), (100, 8192))})

# %% [markdown]
# ## (C) ESG: curva, calibración de Vasicek bajo Q y bajo P, simulación y martingala

# %%
eiopa = pd.read_csv("curva_eiopa.csv"); P_mkt = (1 + eiopa.tipo_spot) ** (-eiopa.plazo)
r0, a, sg = .025, .15, .01
f_inf = np.log(P_mkt[28] / P_mkt[29]); b_Q = f_inf + sg ** 2 / (2 * a ** 2)
def P_vas(T, r0, a, b, sg):
    B = (1 - np.exp(-a * T)) / a; return np.exp((B - T) * (b - sg ** 2 / (2 * a ** 2)) - sg ** 2 * B ** 2 / (4 * a) - B * r0)
P_mod = P_vas(eiopa.plazo.to_numpy(), r0, a, b_Q, sg)
print(f"Caso de calibración: b = f∞ + σ²/(2a²) = 0,035 + 0,01²/(2·0,15²) = {0.035+sg**2/(2*a**2):.5f} → 3,72 %  (ajuste de convexidad {100*sg**2/(2*a**2):.3f} pp)")
print(f"curva: P(0,1) = {P_mkt[0]:.4f}  P(0,5) = {P_mkt[4]:.4f}  P(0,10) = {P_mkt[9]:.4f};  f∞ = {f_inf*100:.3f} %  b_Q = {b_Q*100:.3f} %")
lam_rp = .10; b_P = b_Q - lam_rp * sg / a
print(f"b_P = b_Q − λσ/a = {b_Q*100:.2f} % − {lam_rp*sg/a*100:.2f} % = {b_P*100:.2f} %")
print("Vasicek frente al mercado (P_mod/P_mkt − 1) en T = 1, 5, 10:", np.round(100 * (P_mod / P_mkt - 1).to_numpy()[[0, 4, 9]], 2), "%  (diapositiva: −0,12 | +1,26 | +3,04)")
# AR(1) sobre 30 años mensuales (serie sintética con b_P)
g0 = np.random.default_rng(123); dth, nh = 1 / 12, 360; beta_v = np.exp(-a * dth); sd_v = sg * np.sqrt((1 - beta_v ** 2) / (2 * a)); rh = np.empty(nh + 1); rh[0] = b_P
for t in range(nh): rh[t + 1] = b_P + (rh[t] - b_P) * beta_v + sd_v * g0.standard_normal()
sl_, ic_, *_ = stats.linregress(rh[:-1], rh[1:]); a_hat = -np.log(sl_) / dth; bP_hat = ic_ / (1 - sl_)
print(f"AR(1) con 30 años mensuales: â = {a_hat:.2f} (verdadero 0,15)  b̂_P = {bP_hat*100:.2f} % (verdadero {b_P*100:.2f} %) → mundo real mal estimado con series cortas")

# %%
def simular_vasicek(r0, a, b, sg, Z, dt):
    r = np.empty((Z.shape[0], Z.shape[1] + 1)); r[:, 0] = r0
    for t in range(Z.shape[1]): r[:, t + 1] = r[:, t] + a * (b - r[:, t]) * dt + sg * np.sqrt(dt) * Z[:, t]
    return r
gz = np.random.default_rng(2026); nsim, nst, dt = 1000, 120, 1 / 12; Z = gz.standard_normal((nsim, nst))
rQ = simular_vasicek(r0, a, b_Q, sg, Z, dt); rP = simular_vasicek(r0, a, b_P, sg, Z, dt)
DF = np.exp(-dt * np.cumsum(rQ[:, :-1], axis=1))
print("Test de martingala (media del DF simulado RN frente a mercado y fórmula cerrada):")
tabm = pd.DataFrame({"plazo": [1, 5, 10]}); tabm["mercado"] = [P_mkt[t - 1] for t in tabm.plazo]; tabm["Vasicek cerrada"] = [P_mod[t - 1] for t in tabm.plazo]; tabm["DF simulado RN"] = [DF[:, 12 * t - 1].mean() for t in tabm.plazo]
tabm["MC − mercado %"] = 100 * (tabm["DF simulado RN"] / tabm.mercado - 1); tabm["MC − cerrada %"] = 100 * (tabm["DF simulado RN"] / tabm["Vasicek cerrada"] - 1); print(tabm.round(4).to_string(index=False))
pc = pd.DataFrame({f"{t}a": np.percentile(rQ[:, 12 * t], [5, 50, 95]) * 100 for t in (1, 3, 5, 7, 10)}, index=["p5", "mediana", "p95"]); print("\nEfecto embudo: tipo corto simulado (%) RN por percentil"); print(pc.round(2).to_string())
print("\nTipo medio simulado: Risk-Neutral frente a Real-World (%)"); print(pd.DataFrame({"RN": [rQ[:, 12 * t].mean() * 100 for t in (1, 5, 10)], "RW": [rP[:, 12 * t].mean() * 100 for t in (1, 5, 10)]}, index=["1 año", "5 años", "10 años"]).assign(dif=lambda t: t.RW - t.RN).round(2).to_string())
# Hull-White: desplazamiento determinista que reproduce la curva exactamente
tt = np.arange(nst) * dt
Pm = lambda T: np.interp(T, np.r_[0, eiopa.plazo], np.r_[1, P_mkt.to_numpy()]); ff = lambda T: -(np.log(Pm(T + .01)) - np.log(Pm(T - .01 if T > .01 else 0))) / (.02 if T > .01 else T + .01)
phi = np.array([ff(t) + sg ** 2 / (2 * a ** 2) * (1 - np.exp(-a * t)) ** 2 for t in tt])
xo = simular_vasicek(0.0, a, 0.0, sg, Z, dt); rHW = xo[:, :-1] + phi[None, :]; DFhw = np.exp(-dt * np.cumsum(rHW, axis=1))
print("\nHull-White (desplazamiento φ(t) a la curva): DF simulado frente a mercado")
print(pd.DataFrame({"plazo": [1, 5, 10], "mercado": [P_mkt[t - 1] for t in (1, 5, 10)], "HW simulado": [DFhw[:, 12 * t - 1].mean() for t in (1, 5, 10)]}).assign(dif_pct=lambda t: 100 * (t["HW simulado"] / t.mercado - 1)).round(4).to_string(index=False))
print("\nCosto computacional del bucle anidado (a 1M trayectorias/min):")
print(pd.DataFrame({"N_ext": [100, 1000, 1000, 10000], "N_int": [100, 1000, 10000, 10000]}).assign(total=lambda t: t.N_ext * t.N_int, minutos=lambda t: t.N_ext * t.N_int / 1e6).to_string(index=False))

# %%
fig, axs = plt.subplots(1, 3, figsize=(13, 3.9)); tq = np.arange(nst + 1) * dt
for p_, c_ in ((5, "#1559A6"), (50, "#222"), (95, "#B03A2E")): axs[0].plot(tq, np.percentile(rQ, p_, axis=0) * 100, color=c_, label=f"p{p_}")
axs[0].plot(tq, rQ.mean(0) * 100, "--", color="gray", label="media RN"); axs[0].plot(tq, rP.mean(0) * 100, ":", color="#9A5B12", label="media RW")
axs[0].axhline(b_Q * 100, color="gray", lw=.6); axs[0].set_title("Efecto embudo: tipo corto simulado (RN)"); axs[0].set_xlabel("años"); axs[0].set_ylabel("%"); axs[0].legend(fontsize=7)
axs[1].plot(eiopa.plazo, P_mkt, label="mercado", color="#222"); axs[1].plot(eiopa.plazo, P_mod, "--", label="Vasicek", color="#B03A2E"); axs[1].set_title("Vasicek no reproduce la curva"); axs[1].set_xlabel("plazo"); axs[1].legend(fontsize=7)
axs[2].plot(eiopa.plazo, 100 * (P_mod / P_mkt - 1), color="#B03A2E"); axs[2].axhline(0, color="k", lw=.6); axs[2].set_title("Desviación Vasicek frente a mercado (%)"); axs[2].set_xlabel("plazo (años)")
fig.tight_layout(); plt.show()

# %% [markdown]
# ## (D) Opción de rescate dinámico y BEL
# Póliza de prima única de 10.000 € ×10.000 pólizas, tipo garantizado $g=2\%$, plazo 10 años, rescate $q_t=\min\{q_{base}+k\max(r_t-g-m,0),q_{max}\}$ con $q_{base}=3\%$, $k=3$, $m=0{,}5\%$, $q_{max}=40\%$. BEL $=E^Q[\sum CF\cdot DF]$.

# %%
N0, prima, g_, na = 10000, 10000, .02, 10; q_base, k_, m_, q_max = .03, 3., .005, .40; VC = prima * (1 + g_) ** np.arange(na + 1)
def simular(n, b, r0=r0, seed=2026, sigma=sg, shift=0.0):
    gz = np.random.default_rng(seed); r = np.empty((n, 121)); r[:, 0] = r0 + shift
    for t in range(120): r[:, t + 1] = r[:, t] + a * ((b + shift) - r[:, t]) * (1 / 12) + sigma * np.sqrt(1 / 12) * gz.standard_normal(n)
    return r
def BEL(r, modo="dinamico", q_fijo=q_base, mult=1., masivo=0.):
    n = r.shape[0]; DFm = np.exp(-(1 / 12) * np.cumsum(r[:, :-1], axis=1)); vivas = np.full(n, float(N0)); vp = np.zeros(n); qm = 0
    for t in range(1, na + 1):
        rt = r[:, 12 * t]; q = np.minimum(q_base + k_ * np.maximum(rt - g_ - m_, 0), q_max) if modo == "dinamico" else np.full(n, q_fijo)
        q = np.minimum(q * mult, 1)
        if t == 1: q = 1 - (1 - q) * (1 - masivo)
        qm += q.mean() / na; vp += vivas * q * VC[t] * DFm[:, 12 * t - 1]; vivas = vivas * (1 - q)
    vp += vivas * VC[na] * DFm[:, 12 * na - 1]; return vp.mean() / 1e6, qm
rQ10 = simular(10000, b_Q)
din = BEL(rQ10); est0 = BEL(rQ10, "estatico", q_base); estE = BEL(rQ10, "estatico", din[1])
print(f"BEL dinámico = {din[0]:.2f} M€ (q medio {din[1]:.2%}) · estático q_base = {est0[0]:.2f} · estático con el mismo q medio = {estE[0]:.2f}")
print(f"efecto volumen = {estE[0]-est0[0]:+.2f} M€ · efecto timing (coste de la opción) = {din[0]-estE[0]:+.2f} M€ · opción total = {din[0]-est0[0]:+.2f} M€ ({(din[0]-est0[0])/din[0]:.1%} del BEL)")
# versión determinista sobre la trayectoria media (hoja de Excel)
rm = rQ10.mean(0); rt_m = np.array([rm[12 * t] for t in range(1, na + 1)]); Pm_ = P_mkt[:na].to_numpy()
def bel_det(modo):
    viv = N0; tot = 0
    for t in range(1, na + 1):
        q = min(q_base + k_ * max(rt_m[t - 1] - g_ - m_, 0), q_max) if modo == "din" else q_base
        tot += viv * q * VC[t] * Pm_[t - 1] / 1e6; viv *= (1 - q)
    return tot + viv * VC[na] * Pm_[na - 1] / 1e6
print(f"BEL sobre la trayectoria media: dinámico = {bel_det('din'):.2f} · estático = {bel_det('est'):.2f}  (el estocástico {din[0]:.2f} es mayor: no linealidad)")
print("año 1: q dinámica sobre la trayectoria media =", round(100 * min(q_base + k_ * max(rt_m[0] - g_ - m_, 0), q_max), 2), "%  r̄1 =", round(rt_m[0] * 100, 2), "%")

# %% [markdown]
# ## (E) Test de estrés: siniestralidad, tipos y rescates; reverse stress

# %%
rows = []
for nm, lam_, th_ in (("Base", 1200, 450.), ("Severidad +10 % (θ=495)", 1200, 495.), ("Frecuencia +10 % (λ=1.320)", 1320, 450.), ("Severidad y frecuencia +10 %", 1320, 495.)):
    rr = resumen(fft_agregada(50, 32768, lam_, scale=th_)); rxx = resumen(fft_agregada(50, 32768, lam_, scale=th_, d=2000))
    rows.append((nm, rr["VaR"], 100 * (rr["VaR"] / rb["VaR"] - 1), rr["VaR"] - rr["media"], min(rr["VaR"], 1.1e6), rxx["VaR"], 100 * (rxx["VaR"] / 1131650 - 1)))
print(pd.DataFrame(rows, columns=["escenario", "VaR bruto", "ΔVaR %", "capital VaR−E", "VaR con SL", "VaR con XL", "XL vs base XL %"]).round(1).to_string(index=False))
base_bel = din[0]; res = {}
res["Tipos −100 pb"] = BEL(simular(10000, b_Q, shift=-.01))[0] - base_bel; res["Tipos +100 pb"] = BEL(simular(10000, b_Q, shift=.01))[0] - base_bel
res["Lapse ×1,5"] = BEL(rQ10, mult=1.5)[0] - base_bel; res["Lapse ×0,5"] = BEL(rQ10, mult=.5)[0] - base_bel; res["Rescate masivo 40 % (año 1)"] = BEL(rQ10, masivo=.40)[0] - base_bel
print("\nΔ BEL frente a la base (", round(base_bel, 2), "M€):"); print(pd.DataFrame({"ΔBEL (M€)": res, "Δ %": {k: 100 * v / base_bel for k, v in res.items()}}).round(2).to_string())
# descomposición del choque de tipos −100 pb: efecto descuento (rescate estático) frente a efecto rescate (dinámico)
r_m100 = simular(10000, b_Q, shift=-.01); est_base = BEL(rQ10, "estatico", din[1])[0]; est_m100 = BEL(r_m100, "estatico", din[1])[0]
print(f"Tipos −100 pb con rescate ESTÁTICO (mismo q medio): ΔBEL = {est_m100-est_base:+.2f} M€ (solo efecto descuento) → el resto, {res['Tipos −100 pb']-(est_m100-est_base):+.2f} M€, es el efecto del menor rescate (garantía en dinero)")
print(f"q medio dinámico con −100 pb: {BEL(r_m100)[1]:.2%} frente a {din[1]:.2%} en la base")
print(f"SCR de rescate del modelo = max(lapse×1,5; lapse×0,5; masivo; 0) = {max(res['Lapse ×1,5'], res['Lapse ×0,5'], res['Rescate masivo 40 % (año 1)'], 0):.2f} M€")
desp = [-200, -150, -125, -100, -50, 0, 50, 100]; dB = {d_: 100 * (BEL(simular(10000, b_Q, shift=d_ / 1e4))[0] / base_bel - 1) for d_ in desp}
print("\nReverse stress: Δ BEL (%) según el desplazamiento paralelo de la curva (pb):", {k: round(v, 2) for k, v in dB.items()})
lo, hi = -150, -100; xr = lo + (10 - dB[lo]) * (hi - lo) / (dB[hi] - dB[lo]); print(f"desplazamiento que eleva el BEL un 10 % ≈ {xr:.0f} pb (interpolando entre −150 pb: {dB[-150]:+.1f} % y −100 pb: {dB[-100]:+.1f} %) → tipo corto ≈ {(r0*1e4+xr)/100:.2f} %")

# %%
fig, axs = plt.subplots(1, 2, figsize=(11, 3.8)); nm_ = list(res); cl = ["#B03A2E" if v > 0 else "#1559A6" for v in res.values()]
axs[0].barh(nm_, list(res.values()), color=cl); axs[0].axvline(0, color="k", lw=.6); axs[0].set_title(f"Δ BEL frente a la base ({base_bel:.2f} M€)"); axs[0].set_xlabel("M€")
axs[1].plot(desp, [dB[d_] for d_ in desp], marker="o", color="#1559A6"); axs[1].axhline(10, ls="--", color="#B03A2E"); axs[1].axvline(xr, ls=":", color="gray"); axs[1].set_title("Reverse stress: desplazamiento de la curva"); axs[1].set_xlabel("pb"); axs[1].set_ylabel("Δ BEL %")
fig.tight_layout(); plt.show()

# %% [markdown]
# ## (F) Apoyo a las respuestas: riesgo de modelo (σ), tipos negativos y calibración de k y m

# %%
print("Coste de la opción de rescate y valor de una opción sobre bono según la volatilidad σ (misma curva y mismo forward largo):")
rows = []
for s_ in (.005, .01, .015):
    bq = f_inf + s_ ** 2 / (2 * a ** 2); rr = simular(10000, bq, sigma=s_); d_ = BEL(rr); e0 = BEL(rr, "estatico", q_base)
    # put europeo sobre el bono cupón cero a 5 años con vencimiento en 1 año y strike = forward (Vasicek, Jamshidian)
    Pa, Pb = P_vas(1., r0, a, bq, s_), P_vas(5., r0, a, bq, s_); sp = s_ * np.sqrt((1 - np.exp(-2 * a * 1)) / (2 * a)) * (1 - np.exp(-a * 4)) / a; K = Pb / Pa
    h_ = np.log(Pb / (Pa * K)) / sp + sp / 2; put = K * Pa * stats.norm.cdf(-h_ + sp) - Pb * stats.norm.cdf(-h_)
    rows.append((s_ * 100, bq * 100, d_[0], d_[0] - e0[0], 1e4 * put))
print(pd.DataFrame(rows, columns=["σ %", "b_Q %", "BEL dinámico M€", "opción rescate M€", "put ATM sobre P(1,5) (pb de nominal)"]).round(3).to_string(index=False))
print("\nTipos negativos: fracción de trayectorias con algún tipo < 0 (r0 = 0,2 %, a=0,15, σ=1 %, b=1 %, 10 años):")
gn = np.random.default_rng(3); Zn = gn.standard_normal((5000, 120)); rneg = simular_vasicek(.002, a, .01, sg, Zn, dt)
print(f"   Vasicek/HW: {100*(rneg.min(1) < 0).mean():.1f} % de las trayectorias · tipo medio a 10 años {rneg[:, -1].mean()*100:.2f} % · p5 {np.percentile(rneg[:, -1], 5)*100:.2f} %")
rc = np.empty_like(rneg); rc[:, 0] = .002; ab, bb = a, .01   # CIR con σ_cir = 0,10·√r
for t in range(120): rc[:, t + 1] = np.maximum(rc[:, t] + ab * (bb - rc[:, t]) * dt + .10 * np.sqrt(np.maximum(rc[:, t], 0) * dt) * Zn[:, t], 0)
print(f"   CIR (σ=0,10·√r, 2ab={2*ab*bb:.4f} vs σ²={.10**2:.4f}: Feller {'se cumple' if 2*ab*bb >= .01 else 'no se cumple'}): mínimo {rc.min()*100:.3f} %  · fracción de pasos con r=0: {100*(rc[:, 1:] == 0).mean():.2f} %")
print("\nCalibración de la sensibilidad k a partir de la experiencia (ilustración): q observado frente a (r − g − m)+")
gk = np.random.default_rng(9); diff = gk.uniform(0, .04, 400); q_obs = np.clip(q_base + 3. * diff + gk.normal(0, .006, 400), 0, .4); A = np.c_[np.ones(400), diff]; coef = np.linalg.lstsq(A, q_obs, rcond=None)[0]
print(f"   regresión q = q_base + k·(r−g−m)+ con 400 observaciones sintéticas (k=3, q_base=3 %): q̂_base = {coef[0]:.2%}, k̂ = {coef[1]:.2f}")
