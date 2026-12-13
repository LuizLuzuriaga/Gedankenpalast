# %% [markdown]
# # Tema 8 · Dinámica del superávit y teoría actuarial de la ruina — Ejercicio práctico (Python)
# **Luiz Luzuriaga** · Máster en Ciencias Actuariales y Financieras · Matemática Actuarial de la Estabilidad y Solvencia
#
# Contenido: (A) Cartera base, casos 1 y 2, tabla de Excel, capital de 31.000 € y estrés de severidad, (B) coeficiente de ajuste R y constante de Cramér C para
# exponencial, Erlang-2 e hiperexponencial (con bisección y Pollaczek–Khinchine numérico), (C) colas pesadas: Pareto sin R, (D) simulación de trayectorias y
# convergencia de ψ(u,T), tiempo característico T* y duplicar la frecuencia, (E) apoyo a las respuestas: reaseguro de exceso de pérdida, inversión del superávit,
# VaR anual frente a ruina en un año, y estrés de la tarifa agresiva.
# Todo con `numpy`/`scipy`: la fórmula de Pollaczek–Khinchine se resuelve con la recursión de Panjer (N geométrica) sobre las alturas de escalera.

# %%
import numpy as np, pandas as pd, matplotlib.pyplot as plt
from scipy import stats, optimize, integrate, special
rng = np.random.default_rng(2026)
plt.rcParams.update({"figure.dpi": 110, "axes.grid": True, "grid.alpha": .25, "font.size": 9})

lam, mu, theta, eps = 100, 1000.0, 0.20, 0.005
c = (1 + theta) * lam * mu                                   # prima anual
R_exp = lambda th, m=mu: th / ((1 + th) * m)                 # coeficiente de ajuste (exponencial)
psi_exp = lambda u, th=theta, m=mu: np.exp(-R_exp(th, m) * u) / (1 + th)   # PK exacta (exponencial)
u_lund = lambda R, e=eps: -np.log(e) / R                     # capital de frontera por la cota
u_exac = lambda th, e=eps, m=mu: (1 + th) * m / th * np.log(1 / (e * (1 + th)))   # exacto (exponencial)

# %% [markdown]
# ## (A) Cartera base y casos de las diapositivas
# $R=\theta/[(1+\theta)\mu]$; $\psi(u)=e^{-Ru}/(1+\theta)$; $u^*(\varepsilon)=-\ln\varepsilon/R$ (cota) y $u^*_{exacto}=\frac1R\ln\frac1{\varepsilon(1+\theta)}$.

# %%
R0 = R_exp(theta)
print(f"c = {c:,.0f} €/año   R = {R0:.7f} por €   1/R = {1/R0:,.0f} €   drift esperado = {theta*lam*mu:,.0f} €/año")
print(f"\nCASO 1  u* Lundberg = {u_lund(R0):,.0f} €   u* exacto = {u_exac(theta):,.0f} €   diferencia = {u_lund(R0)-u_exac(theta):,.0f} € ({u_lund(R0)/u_exac(theta)-1:+.1%})   [ln(1+θ)/R = {np.log(1+theta)/R0:,.0f}]")
tab = pd.DataFrame({"u": [10000, 20000, 30000, 40000, 50000]})
tab["Lundberg_%"] = 100 * np.exp(-R0 * tab.u); tab["exacta_%"] = 100 * psi_exp(tab.u); tab["sobreestim_pp"] = tab["Lundberg_%"] - tab["exacta_%"]
print("\nTabla de Excel (ψ(u) según el capital):"); print(tab.round(3).to_string(index=False))
print("\nCASO 2  sensibilidad al recargo (ε = 0,5 %):")
t2 = pd.DataFrame({"theta": [.10, .20, .30, .40]}); t2["R_1e-4"] = [R_exp(t) * 1e4 for t in t2.theta]; t2["u*_exacto"] = [u_exac(t) for t in t2.theta]; t2["u*_Lundberg"] = [u_lund(R_exp(t)) for t in t2.theta]
t2["ahorro_vs_anterior"] = t2["u*_exacto"].diff()
print(t2.round(1).to_string(index=False))
print(f"   10 % → 30 %: capital {u_exac(.1):,.0f} → {u_exac(.3):,.0f} ({u_exac(.3)/u_exac(.1)-1:.1%});  la tarifa agresiva exige {u_exac(.1)/u_exac(.3):.2f}× más capital; R se multiplica por {R_exp(.3)/R_exp(.1):.2f}")
u0 = 31000
print(f"\n¿Bastan {u0:,} €?  ψ exacta = {100*psi_exp(u0):.3f} %   cota de Lundberg = {100*np.exp(-R0*u0):.3f} %   (30.696 < 31.000 < 31.790)")
mu2 = 1100; th2 = c / (lam * mu2) - 1
print(f"\nESTRÉS: severidad +10 % con tarifa fija: θ efectivo = {th2:.2%}   ψ(31.000) = {100*psi_exp(u0, th2, mu2):.3f} % (antes {100*psi_exp(u0):.3f} %)")
print("Ejercicio del superávit con ruina intermedia: U(0,04) = 5.000 + 120.000·0,04 − 10.800 =", 5000 + 120000 * .04 - 10800, " · saldo final U(0,08) =", 5000 + 120000 * .08 - 11600)

# %% [markdown]
# ## (B) Coeficiente de ajuste general: exponencial, Erlang-2 e hiperexponencial
# Se resuelve $\lambda[M_X(r)-1]=cr$ por bisección (excluyendo la raíz trivial $r=0$), se calcula $C=\theta\mu/(M'(R)-(1+\theta)\mu)$ y se compara con el capital exacto por Pollaczek–Khinchine
# discretizado (alturas de escalera con densidad $P(X>x)/\mu$ y recursión de Panjer con $N$ geométrica de parámetro $\rho=1/(1+\theta)$).

# %%
sev = {
 "Erlang-2 (CV²=0,5)": dict(mgf=lambda r: (1 - 500 * r) ** -2.0, dmgf=lambda r: 1000 * (1 - 500 * r) ** -3.0, rmax=1 / 500, G=lambda x: 1 - np.exp(-2 * x / 1000) * (1 + x / 1000)),
 "Exponencial (CV²=1)": dict(mgf=lambda r: 1 / (1 - mu * r), dmgf=lambda r: mu / (1 - mu * r) ** 2, rmax=1 / mu, G=lambda x: 1 - np.exp(-x / mu)),
 "Hiperexp. (CV²=3)": dict(mgf=lambda r: .8 / (1 - 500 * r) + .2 / (1 - 3000 * r), dmgf=lambda r: .8 * 500 / (1 - 500 * r) ** 2 + .2 * 3000 / (1 - 3000 * r) ** 2, rmax=1 / 3000, G=lambda x: (.8 * 500 * (1 - np.exp(-x / 500)) + .2 * 3000 * (1 - np.exp(-x / 3000))) / 1000),
}
def lundberg_R(mgf, rmax, lam=lam, c=c):
    h = lambda r: lam * (mgf(r) - 1) - c * r
    rs = np.linspace(rmax * 1e-3, rmax * (1 - 1e-9), 20000); v = h(rs); i = np.where((v[:-1] < 0) & (v[1:] >= 0))[0][0]
    return optimize.brentq(h, rs[i], rs[i + 1], xtol=1e-16)

# bisección a mano para Erlang-2 (tabla de la diapositiva)
h_er = lambda r: lam * ((1 - 500 * r) ** -2.0 - 1) - c * r
print("Erlang-2: h(r) = 100[(1−500r)^−2 − 1] − 120.000 r")
for r_ in (2.00e-4, 3.00e-4, 2.50e-4, 2.25e-4): print(f"   r = {r_*1e4:.2f}e-4   h(r) = {h_er(r_):+.3f}")
lo, hi = 2.0e-4, 3.0e-4
for _ in range(40):
    m_ = (lo + hi) / 2
    if h_er(m_) < 0: lo = m_
    else: hi = m_
print(f"   tras 40 bisecciones: R = {m_:.6e}")

def pk_psi(Gf, th, umax, h):
    """PK por discretización de las alturas de escalera (cdf exacta Gf de L, densidad P(X>x)/μ) y recursión de Panjer (N geométrica): (u, ψ_inf, ψ_sup)."""
    rho = 1 / (1 + th); n = int(round(umax / h)); G = Gf(np.arange(0, n + 2) * h)
    def compuesta(f):
        den = 1 - rho * f[0]; g = np.zeros(n + 1); g[0] = (1 - rho) / den
        for s in range(1, n + 1): g[s] = rho / den * np.dot(f[1:s + 1], g[s - 1::-1][:s])
        return g
    f_up = np.zeros(n + 1); f_up[1:] = np.diff(G)[:n]                       # masa en k·h  (redondeo hacia arriba)
    f_lo = np.zeros(n + 1); f_lo[0] = G[1]; f_lo[1:] = np.diff(G)[1:n + 1]  # masa en (k-1)·h (redondeo hacia abajo)
    return np.arange(n + 1) * h, 1 - np.cumsum(compuesta(f_lo)), 1 - np.cumsum(compuesta(f_up))

def u_star_pk(Gf, th, e, umax, h):
    u, lo_, up_ = pk_psi(Gf, th, umax, h); psi = (lo_ + up_) / 2
    i = np.where(psi <= e)[0][0]; f = (np.log(psi[i - 1]) - np.log(e)) / (np.log(psi[i - 1]) - np.log(psi[i]))
    return u[i - 1] + f * h, np.max(up_ - lo_)

# comprobación de la discretización con la exponencial (fórmula cerrada)
u_chk, lo_, up_ = pk_psi(sev["Exponencial (CV²=1)"]["G"], theta, 40000, 20)
print(f"\nVerificación PK discreto (exponencial, h=20): ψ(30.000) = {100*(lo_[1500]+up_[1500])/2:.4f} % frente a {100*psi_exp(30000):.4f} % exacto (anchura de la cota {100*(up_[1500]-lo_[1500]):.4f} pp)")
rows = []
for nm, d in sev.items():
    R = lundberg_R(d["mgf"], d["rmax"]); C = theta * mu / (d["dmgf"](R) - (1 + theta) * mu)
    ue, w = u_star_pk(d["G"], theta, eps, 90000, 10)
    rows.append((nm, R * 1e4, C, u_lund(R), np.log(C / eps) / R, ue))
tabB = pd.DataFrame(rows, columns=["severidad", "R_1e-4", "C", "u*_Lundberg", "u*_Cramér", "u*_exacto(PK)"]); tabB["Lundberg/exacto"] = tabB["u*_Lundberg"] / tabB["u*_exacto(PK)"]
print("\nTabla de las diapositivas (media 1.000 €, θ=20 %, ε=0,5 %):"); print(tabB.round(3).to_string(index=False))
print(f"\nR(θ=10 %→30 %): ×{R_exp(.3)/R_exp(.1):.2f}   R según CV²: exp→hiper = ÷{tabB.iloc[1,1]/tabB.iloc[2,1]:.2f}   capital hiperexp / Erlang = {tabB.iloc[2,5]/tabB.iloc[0,5]:.2f}×")

# %%
# R frente a θ y frente a la variabilidad (θ de 10 % a 30 %: R ×2,5)
for th_ in (.10, .20, .30):
    cc = (1 + th_) * lam * mu; Rs = [lundberg_R(d["mgf"], d["rmax"], lam, cc) for d in sev.values()]
    print(f"θ = {th_:.0%}:  R Erlang-2 = {Rs[0]*1e4:.3f}   exponencial = {Rs[1]*1e4:.3f}   hiperexponencial = {Rs[2]*1e4:.3f}   (·10⁻⁴ por €)")

# %% [markdown]
# ## (C) Colas pesadas: cuando el coeficiente de ajuste no existe
# Pareto (Lomax) con media 1.000 €: no existe $M_X(r)$ para $r>0$. Se compara la aproximación asintótica $\psi(u)\sim\frac1\theta\frac1\mu\int_u^\infty P(X>x)dx$ con el cálculo numérico por PK.

# %%
rows = []
for al, umax, h in ((3.0, 160000, 20), (2.0, 1_400_000, 100)):
    s = mu * (al - 1); Gp = lambda x, s=s, al=al: 1 - (s / (s + x)) ** (al - 1)
    u_as = s * ((1 / (theta * eps)) ** (1 / (al - 1)) - 1)
    uu, lo_, up_ = pk_psi(Gp, theta, umax, h); psi_n = (lo_ + up_) / 2; i = np.where(psi_n <= eps)[0][0]
    u_num = uu[i - 1] + (np.log(psi_n[i - 1]) - np.log(eps)) / (np.log(psi_n[i - 1]) - np.log(psi_n[i])) * h
    rows.append((f"Pareto α={al:.0f}", u_as, u_num, np.max(up_ - lo_)))
    if al == 3.0:
        i61 = int(61200 / h); print(f"Pareto α=3: con 61.200 € la ruina numérica ronda el {100*(lo_[i61]+up_[i61])/2:.2f} %  (asintótica: {100*(s/(s+61200))**(al-1)/theta:.2f} %)")
rows.insert(0, ("Exponencial", u_exac(theta), u_exac(theta), 0))
print(pd.DataFrame(rows, columns=["severidad", "u* asintótico", "u* numérico (PK)", "anchura de cota"]).round(4).to_string(index=False))
print("\nDecaimiento: exponencial ψ(u) ∝ e^{-Ru} (recta en escala log) frente a Pareto ψ(u) ∝ u^{-(α-1)} (potencia):")
for u_ in (30000, 60000, 120000, 240000):
    s3 = 2000; s2 = 1000
    print(f"   u = {u_:>7,}   exponencial {100*psi_exp(u_):10.4f} %   asintótica Pareto α=3: {100*min(1,(s3/(s3+u_))**2/theta):8.3f} %   α=2: {100*min(1,(s2/(s2+u_))/theta):8.3f} %")

# %% [markdown]
# ## (D) Simulación de trayectorias del superávit y convergencia de ψ(u,T)
# Instantes de siniestro de Poisson (tiempos exponenciales de tasa λ), severidades exponenciales; la ruina solo puede ocurrir en un siniestro (entre siniestros el superávit sube).

# %%
def ruin_times(u, T, n, rng, lam=lam, mu=mu, c=c, chunk=5000):
    nm = int(stats.poisson.ppf(1 - 1e-12, lam * T)); out = np.empty(n)
    for a in range(0, n, chunk):
        m = min(chunk, n - a)
        t = np.cumsum(rng.exponential(1 / lam, (m, nm)), axis=1); U = u + c * t - np.cumsum(rng.exponential(mu, (m, nm)), axis=1)
        bad = (U < 0) & (t <= T); has = bad.any(1); out[a:a + m] = np.where(has, t[np.arange(m), bad.argmax(1)], np.inf)
    return out
capitales = [10000, 20000, 30000]; hor = [.25, .5, 1, 2, 5]; NS = 100_000
g = np.random.default_rng(123); res = {}
for u_ in capitales: res[u_] = ruin_times(u_, 5, NS, g)
sim = pd.DataFrame({f"T={h_}": [100 * np.mean(res[u_] <= h_) for u_ in capitales] for h_ in hor}, index=[f"u={u_:,}" for u_ in capitales])
sim.insert(0, "ψ(u) exacta (T=∞)", [100 * psi_exp(u_) for u_ in capitales])
print(f"ψ̂(u,T) en % con n = {NS:,} trayectorias por capital (error estándar ≈ ±{100*np.sqrt(.157*.843/NS):.2f} pp en el 15,7 %):"); print(sim.round(2).to_string())
print("\nFracción de ψ(u) recogida a T = 1 y T = 5:"); print((sim[["T=1", "T=5"]].div(sim["ψ(u) exacta (T=∞)"], axis=0) * 100).round(1).to_string())
Tstar = lambda u_: u_ / (lam * mu / (1 - mu * R0) ** 2 - c)
print(f"\nλM'(R) − c = {lam*mu/(1-mu*R0)**2 - c:,.0f} €/año;  T* = u/(λM'(R)−c):  u=10.000 → {Tstar(10000):.2f} años · u=30.000 → {Tstar(30000):.2f} años;  4·T* = {4*Tstar(10000):.1f} y {4*Tstar(30000):.1f}")
# duplicar la frecuencia: ψ_doble(u,1) = ψ_base(u,2)
gd = np.random.default_rng(7)
print("\nDuplicar la frecuencia (λ=200, c=240.000):  ψ_doble(u,1) frente a ψ_base(u,2)")
for u_ in (10000, 20000):
    pd_ = np.mean(ruin_times(u_, 1, 50000, gd, lam=200, c=240000) <= 1); pb_ = np.mean(ruin_times(u_, 2, 50000, gd) <= 2)
    print(f"   u = {u_:,}:  doble(T=1) = {100*pd_:.2f} %   base(T=2) = {100*pb_:.2f} %   ψ(u) = {100*psi_exp(u_):.2f} % (ambas)")

# %%
def trayectoria(u, T, rng, lam=lam, mu=mu, c=c):
    nm = int(stats.poisson.ppf(1 - 1e-12, lam * T)); t = np.cumsum(rng.exponential(1 / lam, nm)); t = t[t <= T]; X = rng.exponential(mu, len(t))
    ts = [0.0]; Us = [u]
    for k in range(len(t)):
        ts += [t[k], t[k]]; Us += [u + c * t[k] - X[:k].sum(), u + c * t[k] - X[:k + 1].sum()]
    ts.append(T); Us.append(u + c * T - X.sum()); return np.array(ts), np.array(Us)
fig, axs = plt.subplots(1, 2, figsize=(11, 4)); gt = np.random.default_rng(11); nr = 0
for k in range(6):
    t_, U_ = trayectoria(5000, 1, gt); ruin = (U_ < 0).any(); nr += ruin; axs[0].plot(t_, U_, lw=1, color="#B03A2E" if ruin else "#1559A6")
axs[0].axhline(0, color="k", lw=.8); axs[0].set_title(f"Seis trayectorias de U(t), u = 5.000 € ({nr} con ruina, en rojo)"); axs[0].set_xlabel("años"); axs[0].set_ylabel("€")
# ejercicio de la diapositiva: u=5.000, c=120.000/año, siniestros 1.900 (t=0,02), 8.900 (t=0,04) y 800 (t=0,08)
tt = [0, .02, .02, .04, .04, .08, .08]; UU = [5000, 5000 + 2400, 5500, 5500 + 2400, -1000, -1000 + 4800, 3000]
axs[1].plot(tt, UU, color="#1559A6", marker="o", ms=3); axs[1].fill_between([0.04, .08], -1500, 0, color="#B03A2E", alpha=.12)
axs[1].axhline(0, color="k", lw=.8); axs[1].annotate("ruina en t = 0,04 (déficit 1.000 €)", (.04, -1000), (.045, 2500), arrowprops=dict(arrowstyle="->"))
axs[1].set_title("Ejercicio: ruina intermedia y saldo final +3.000 €"); axs[1].set_xlabel("años")
fig.tight_layout(); plt.show()

# %%
fig, axs = plt.subplots(1, 3, figsize=(13, 3.9)); uu = np.linspace(0, 50000, 300)
axs[0].semilogy(uu, np.exp(-R0 * uu), label="Cota de Lundberg e^{-Ru}", color="#B03A2E"); axs[0].semilogy(uu, psi_exp(uu), label="ψ(u) exacta (PK)", color="#1559A6"); axs[0].axhline(eps, ls="--", color="k", lw=.8, label="ε = 0,5 %")
axs[0].set_ylim(1e-4, 1); axs[0].set_title("Cota y probabilidad de ruina exacta"); axs[0].set_xlabel("capital inicial u (€)"); axs[0].legend(fontsize=7)
th_g = np.linspace(.05, .5, 100); axs[1].plot(th_g, [u_exac(t) for t in th_g], label="exacto", color="#1559A6"); axs[1].plot(th_g, [u_lund(R_exp(t)) for t in th_g], label="Lundberg", color="#B03A2E", ls="--")
axs[1].set_title("Capital de frontera según el recargo θ"); axs[1].set_xlabel("θ"); axs[1].set_ylabel("u* (€)"); axs[1].legend(fontsize=7)
Th = np.array([.25, .5, 1, 2, 5]); [axs[2].plot(Th, [100 * np.mean(res[u_] <= h_) for h_ in Th], marker="o", label=f"u={u_:,}") for u_ in capitales]
[axs[2].axhline(100 * psi_exp(u_), ls=":", color="gray", lw=.8) for u_ in capitales]; axs[2].set_title("ψ̂(u,T) converge a ψ(u)"); axs[2].set_xlabel("horizonte T (años)"); axs[2].set_ylabel("%"); axs[2].legend(fontsize=7)
fig.tight_layout(); plt.show()

# %% [markdown]
# ## (E) Apoyo cuantitativo a las preguntas de repaso y debate
# E1: reaseguro de exceso de pérdida · E2: inversión del superávit · E3: VaR anual frente a ruina en un año (Capital de Frontera frente a SCR) · E4: estrés de la tarifa agresiva · E5: ψ(u,T) acotada por e^{-Ru}.

# %%
# E1) Exceso de pérdida con retención M: R de los siniestros retenidos y prima neta de reaseguro (recargo del reasegurador 30 %)
def xl_row(M, load=.30):
    ced = lam * mu * np.exp(-M / mu) if np.isfinite(M) else 0.0; prem = (1 + load) * ced; cnet = c - prem; ret = lam * mu - ced
    if np.isfinite(M):
        b = 1 / mu; mgf = lambda r: b * np.expm1((r - b) * M) / (r - b) + np.exp((r - b) * M)
    else: mgf = lambda r: 1 / (1 - mu * r)
    h = lambda r: lam * (mgf(r) - 1) - cnet * r; rs = np.linspace(1e-7, (1 / mu * .999999 if not np.isfinite(M) else 2e-3), 40000); v = np.array([h(r) for r in rs]); i = np.where((v[:-1] < 0) & (v[1:] >= 0))[0][0]
    R = optimize.brentq(h, rs[i], rs[i + 1], xtol=1e-16)
    return dict(retención=M, coste_cedido=ced, prima_reaseguro=prem, prima_neta=cnet, coste_retenido=ret, margen=cnet - ret, R_1e4=R * 1e4, u_star_Lundberg=u_lund(R), cota_31000_pct=100 * np.exp(-R * 31000))
xl = pd.DataFrame([xl_row(M) for M in (1000, 2000, 3000, 5000, np.inf)])
print(xl.round(1).to_string(index=False))

# %%
# E2) Inversión del superávit a un tipo δ determinista (horizonte 30 años): ψ̂(u) para varios u
def psi_interes(u, delta, T=30, n=40000, seed=1):
    g = np.random.default_rng(seed); t = np.zeros(n); U = np.full(n, float(u)); alive = np.ones(n, bool); ruin = np.zeros(n, bool)
    while alive.any():
        dt = g.exponential(1 / lam, n); tn = t + dt; ok = alive & (tn <= T)
        gr = (np.exp(delta * dt) - 1) / delta if delta > 0 else dt
        Un = U * np.exp(delta * dt) + c * gr - g.exponential(mu, n); U = np.where(ok, Un, U); newr = ok & (U < 0); ruin |= newr; t = tn; alive = ok & ~newr
    return ruin.mean()
inv = pd.DataFrame({f"δ={d*100:.0f} %": [100 * psi_interes(u_, d) for u_ in (10000, 20000, 30000)] for d in (0, .02, .04)}, index=["u=10.000", "u=20.000", "u=30.000"])
inv.insert(0, "ψ(u) exacta (δ=0, T=∞)", [100 * psi_exp(u_) for u_ in (10000, 20000, 30000)])
print("ψ̂(u, T=30 años) en %, con rentabilidad determinista δ sobre el superávit (40.000 trayectorias):"); print(inv.round(2).to_string())

# %%
# E3) Capital de Frontera frente a SCR: VaR 99,5 % de la siniestralidad anual menos primas, y ψ(u,1) ≤ 0,5 %
def cdf_S(x, lam_=lam):  # S(1) compuesta: Poisson(λ) de exponenciales
    n = np.arange(1, 400); pn = stats.poisson.pmf(n, lam_); return stats.poisson.pmf(0, lam_) + np.sum(pn * stats.gamma.cdf(x, a=n, scale=mu))
var995 = optimize.brentq(lambda x: cdf_S(x) - .995, 1000, 400000)
print(f"VaR 99,5 % de S(1) = {var995:,.0f} €  →  neto de primas: {var995 - c:,.0f} €  (≈ 19.200 € de la diapositiva)")
gs = np.random.default_rng(99); us = np.array([22000, 24000, 26000, 28000, 30000]); NSIM = 300_000
ps = np.array([np.mean(ruin_times(u_, 1, NSIM, gs) <= 1) for u_ in us])
print("ψ̂(u,1) con 300.000 trayectorias:", dict(zip(us.tolist(), np.round(100 * ps, 3).tolist())))
ok = ps > 0; f_ = np.polyfit(us[ok], np.log(ps[ok]), 1); u1 = (np.log(eps) - f_[1]) / f_[0]
print(f"capital para ψ(u,1) ≤ 0,5 % (interpolación log-lineal) ≈ {u1:,.0f} €   |   ψ(u) ≤ 0,5 % exacta = {u_exac(theta):,.0f} €   |   cota de Lundberg = {u_lund(R0):,.0f} €")

# %%
# E4) Estrés de la tarifa: capital fijado en u*(θ) y severidad que sube un s %
rows = []
for nm, th_ in (("Agresiva θ=10 %", .10), ("Prudente θ=30 %", .30)):
    cc = (1 + th_) * lam * mu; u_ = u_exac(th_)
    for s_ in (0, .025, .05, .075, .10):
        m2 = mu * (1 + s_); the = cc / (lam * m2) - 1
        rows.append((nm, u_, 100 * s_, 100 * the, 100 * (psi_exp(u_, the, m2) if the > 0 else 1.0)))
e4 = pd.DataFrame(rows, columns=["tarifa", "capital u*", "alza severidad %", "θ efectivo %", "ψ(u*) %"])
print(e4.round(2).to_string(index=False))
print(f"\nRentabilidad esperada por unidad de capital: agresiva {theta/2*lam*mu/u_exac(.1):.1%} · prudente {.3*lam*mu/u_exac(.3):.1%} (resultado técnico esperado θλμ / capital)")
# E5) ψ(u,T) ≤ ψ(u) ≤ e^{-Ru} comprobado
print("\nComprobación de la cadena ψ(u,T) ≤ ψ(u) ≤ e^{-Ru} (u = 20.000, T = 5):", f"{100*np.mean(res[20000]<=5):.2f} % ≤ {100*psi_exp(20000):.2f} % ≤ {100*np.exp(-R0*20000):.2f} %")
