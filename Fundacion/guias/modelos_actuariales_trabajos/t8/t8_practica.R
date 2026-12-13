# =====================================================================
# Tema 8 - Dinamica del superavit y teoria actuarial de la ruina
# Ejercicio practico en R (solo base R) - Luiz Luzuriaga
# Master en Ciencias Actuariales y Financieras - Matematica Actuarial de la
# Estabilidad y Solvencia de la Actividad Aseguradora
# Contenido: (A) casos 1 y 2 y tabla de Excel, (B) coeficiente de ajuste y constante de Cramer
# (exponencial, Erlang-2, hiperexponencial) con PK numerico, (C) colas pesadas, (D) simulacion de
# trayectorias del superavit (codigo de la diapositiva) y convergencia de psi(u,T), (E) reaseguro XL,
# estres de tarifa y VaR anual frente a ruina en un anio.
# =====================================================================
lambda <- 100; mu <- 1000; theta <- 0.2; eps <- 0.005
c_rate <- (1 + theta) * lambda * mu
R_exp   <- function(th, m = mu) th / ((1 + th) * m)
psi_exp <- function(u, th = theta, m = mu) exp(-R_exp(th, m) * u) / (1 + th)
u_lund  <- function(R, e = eps) -log(e) / R
u_exac  <- function(th, e = eps, m = mu) (1 + th) * m / th * log(1 / (e * (1 + th)))

# ---------------- (A) Casos de las diapositivas ----------------
R0 <- R_exp(theta)
cat(sprintf("c = %.0f euros/anio  R = %.7f por euro  1/R = %.0f euros  deriva esperada = %.0f euros/anio\n", c_rate, R0, 1 / R0, theta * lambda * mu))
cat(sprintf("\nCASO 1  u* Lundberg = %.0f   u* exacto = %.0f   diferencia = %.0f euros (%+.1f%%)   [ln(1+theta)/R = %.0f]\n",
            u_lund(R0), u_exac(theta), u_lund(R0) - u_exac(theta), 100 * (u_lund(R0) / u_exac(theta) - 1), log(1 + theta) / R0))
u <- c(10000, 20000, 30000, 40000, 50000)
tab <- data.frame(u = u, Lundberg_pct = 100 * exp(-R0 * u), exacta_pct = 100 * psi_exp(u)); tab$sobreestim_pp <- tab$Lundberg_pct - tab$exacta_pct
cat("\nTabla de Excel (psi(u) segun el capital):\n"); print(round(tab, 3), row.names = FALSE)
th <- c(.1, .2, .3, .4)
t2 <- data.frame(theta = th, R_1e4 = R_exp(th) * 1e4, u_exacto = u_exac(th), u_Lundberg = u_lund(R_exp(th))); t2$ahorro <- c(NA, diff(t2$u_exacto))
cat("\nCASO 2  sensibilidad al recargo (eps = 0,5%):\n"); print(round(t2, 1), row.names = FALSE)
cat(sprintf("   10%% -> 30%%: capital %.0f -> %.0f (%.1f%%); la tarifa agresiva exige %.2f veces mas capital; R se multiplica por %.2f\n",
            u_exac(.1), u_exac(.3), 100 * (u_exac(.3) / u_exac(.1) - 1), u_exac(.1) / u_exac(.3), R_exp(.3) / R_exp(.1)))
u0 <- 31000; mu2 <- 1100; th2 <- c_rate / (lambda * mu2) - 1
cat(sprintf("\nBastan 31.000 euros?  psi exacta = %.3f%%  cota de Lundberg = %.3f%%\n", 100 * psi_exp(u0), 100 * exp(-R0 * u0)))
cat(sprintf("ESTRES: severidad +10%% con tarifa fija: theta efectivo = %.2f%%  psi(31.000) = %.3f%% (antes %.3f%%)\n", 100 * th2, 100 * psi_exp(u0, th2, mu2), 100 * psi_exp(u0)))

# ---------------- (B) Coeficiente de ajuste general ----------------
sev <- list(
  "Erlang-2 (CV2=0,5)"   = list(mgf = function(r) (1 - 500 * r)^-2,  dmgf = function(r) 1000 * (1 - 500 * r)^-3, rmax = 1 / 500,  G = function(x) 1 - exp(-2 * x / 1000) * (1 + x / 1000)),
  "Exponencial (CV2=1)"  = list(mgf = function(r) 1 / (1 - mu * r),   dmgf = function(r) mu / (1 - mu * r)^2,     rmax = 1 / mu,   G = function(x) 1 - exp(-x / mu)),
  "Hiperexp. (CV2=3)"    = list(mgf = function(r) .8 / (1 - 500 * r) + .2 / (1 - 3000 * r), dmgf = function(r) .8 * 500 / (1 - 500 * r)^2 + .2 * 3000 / (1 - 3000 * r)^2, rmax = 1 / 3000, G = function(x) (.8 * 500 * (1 - exp(-x / 500)) + .2 * 3000 * (1 - exp(-x / 3000))) / 1000))
lundberg_R <- function(mgf, rmax, lam = lambda, cc = c_rate) {
  h <- function(r) lam * (mgf(r) - 1) - cc * r
  rs <- seq(rmax * 1e-3, rmax * (1 - 1e-9), length.out = 20000); v <- h(rs); i <- which(v[-length(v)] < 0 & v[-1] >= 0)[1]
  uniroot(h, c(rs[i], rs[i + 1]), tol = 1e-16)$root }
h_er <- function(r) lambda * ((1 - 500 * r)^-2 - 1) - c_rate * r
cat("\nErlang-2: h(r) = 100[(1-500r)^-2 - 1] - 120.000 r\n"); for (r in c(2.00e-4, 3.00e-4, 2.50e-4, 2.25e-4)) cat(sprintf("   r = %.2fe-4   h(r) = %+.3f\n", r * 1e4, h_er(r)))
lo <- 2e-4; hi <- 3e-4; for (k in 1:40) { m <- (lo + hi) / 2; if (h_er(m) < 0) lo <- m else hi <- m }; cat(sprintf("   tras 40 bisecciones: R = %.6e\n", m))

pk_psi <- function(Gf, th, umax, h) {              # PK discretizado: cdf exacta de las alturas de escalera + recursion de Panjer (N geometrica)
  rho <- 1 / (1 + th); n <- round(umax / h); G <- Gf((0:(n + 1)) * h)
  comp <- function(f) { den <- 1 - rho * f[1]; g <- numeric(n + 1); g[1] <- (1 - rho) / den
    for (s in 1:n) g[s + 1] <- rho / den * sum(f[2:(s + 1)] * g[s:1]); g }
  fup <- c(0, diff(G)[1:n]); flo <- c(G[2], diff(G)[2:(n + 1)])
  list(u = (0:n) * h, lo = 1 - cumsum(comp(flo)), up = 1 - cumsum(comp(fup))) }
u_star_pk <- function(Gf, th, e, umax, h) { p <- pk_psi(Gf, th, umax, h); psi <- (p$lo + p$up) / 2; i <- which(psi <= e)[1]
  f <- (log(psi[i - 1]) - log(e)) / (log(psi[i - 1]) - log(psi[i])); c(p$u[i - 1] + f * h, max(p$up - p$lo)) }
rowsB <- do.call(rbind, lapply(names(sev), function(nm) { d <- sev[[nm]]; R <- lundberg_R(d$mgf, d$rmax); C <- theta * mu / (d$dmgf(R) - (1 + theta) * mu)
  ue <- u_star_pk(d$G, theta, eps, 90000, 20)[1]
  data.frame(severidad = nm, R_1e4 = R * 1e4, C = C, u_Lundberg = u_lund(R), u_Cramer = log(C / eps) / R, u_exacto_PK = ue, cociente = u_lund(R) / ue) }))
cat("\nTabla de las diapositivas (media 1.000 euros, theta = 20%, eps = 0,5%):\n"); print(format(rowsB, digits = 5), row.names = FALSE)

# ---------------- (C) Colas pesadas ----------------
cat("\nColas pesadas (Pareto con media 1.000 euros): u* asintotico y numerico (PK)\n")
for (al in c(3, 2)) { s <- mu * (al - 1); Gp <- function(x) 1 - (s / (s + x))^(al - 1)
  uas <- s * ((1 / (theta * eps))^(1 / (al - 1)) - 1); num <- if (al == 3) u_star_pk(Gp, theta, eps, 160000, 40) else u_star_pk(Gp, theta, eps, 1400000, 200)
  cat(sprintf("   Pareto alfa = %d:  asintotico = %.0f   numerico = %.0f   (anchura de la cota %.5f)
", al, uas, num[1], num[2])) }

# ---------------- (D) Simulacion de trayectorias (codigo de la diapositiva) ----------------
set.seed(123); T_max <- 5
tiempo_ruina <- function(u, lambda, mu, c_rate, T_max) {
  n_max <- qpois(1 - 1e-12, lambda * T_max); t <- cumsum(rexp(n_max, rate = lambda)); X <- rexp(n_max, rate = 1 / mu)
  U <- u + c_rate * t - cumsum(X); ruina <- which(U < 0 & t <= T_max); if (length(ruina) == 0) Inf else t[ruina[1]] }
n_sim <- 10000; capitales <- c(10000, 20000, 30000); horizontes <- c(0.25, 0.5, 1, 2, 5)
taus <- lapply(capitales, function(u) replicate(n_sim, tiempo_ruina(u, lambda, mu, c_rate, T_max)))
tabla <- sapply(taus, function(tau) sapply(horizontes, function(h) mean(tau <= h))); dimnames(tabla) <- list(paste0("T=", horizontes), paste0("u=", capitales))
cat("\npsi(u,T) simulada (%), n_sim = 10.000:\n"); print(round(100 * t(tabla), 2)); cat("Referencia exacta (T=infinito):", round(100 * psi_exp(capitales), 2), "\n")
Tstar <- function(u) u / (lambda * mu / (1 - mu * R0)^2 - c_rate)
cat(sprintf("lambda M'(R) - c = %.0f euros/anio; T* = u/(lambda M'(R)-c): u=10.000 -> %.2f anios; u=30.000 -> %.2f anios\n", lambda * mu / (1 - mu * R0)^2 - c_rate, Tstar(10000), Tstar(30000)))
cat("\nDuplicar la frecuencia: psi_doble(u,1) frente a psi_base(u,2)\n")
for (u in c(10000, 20000)) { pd <- mean(replicate(20000, tiempo_ruina(u, 200, mu, 240000, 1)) <= 1); pb <- mean(replicate(20000, tiempo_ruina(u, 100, mu, c_rate, 2)) <= 2)
  cat(sprintf("   u = %d:  doble(T=1) = %.2f%%   base(T=2) = %.2f%%   psi(u) = %.2f%%\n", u, 100 * pd, 100 * pb, 100 * psi_exp(u))) }
png("t8_R_trayectorias.png", 1500, 700, res = 150); par(mfrow = c(1, 2), mar = c(4, 4, 3, 1)); set.seed(5)
plot(NA, xlim = c(0, 1), ylim = c(-15000, 40000), xlab = "anios", ylab = "euros", main = "Cinco trayectorias de U(t), u = 10.000"); abline(h = 0)
for (k in 1:5) { n <- rpois(1, 100); t <- sort(runif(n)); X <- rexp(n, 1 / mu); tt <- c(0, rep(t, each = 2), 1); U <- numeric(length(tt)); U[1] <- 10000
  for (j in 1:n) { U[2 * j] <- 10000 + c_rate * t[j] - sum(X[seq_len(j - 1)]); U[2 * j + 1] <- 10000 + c_rate * t[j] - sum(X[1:j]) }; U[length(tt)] <- 10000 + c_rate - sum(X)
  lines(tt, U, col = if (any(U < 0)) "#B03A2E" else "#1559A6") }
plot(c(0, .02, .04, .08), c(5000, 5500, -1000, 3000), type = "s", col = "#1559A6", xlab = "anios", ylab = "euros", main = "Ejercicio: ruina en t=0,04"); abline(h = 0); dev.off()
png("t8_R_psi.png", 1500, 700, res = 150); par(mfrow = c(1, 2), mar = c(4, 4, 3, 1)); uu <- seq(0, 50000, length.out = 300)
plot(uu, exp(-R0 * uu), type = "l", log = "y", ylim = c(1e-4, 1), col = "#B03A2E", xlab = "capital u", ylab = "probabilidad", main = "Cota y exacta"); lines(uu, psi_exp(uu), col = "#1559A6"); abline(h = eps, lty = 2)
tg <- seq(.05, .5, length.out = 100); plot(tg, u_exac(tg), type = "l", col = "#1559A6", xlab = "theta", ylab = "capital u*", main = "Capital de frontera"); lines(tg, u_lund(R_exp(tg)), col = "#B03A2E", lty = 2); dev.off()
png("t8_R_convergencia.png", 1100, 700, res = 150); par(mar = c(4, 4, 3, 1)); plot(horizontes, 100 * tabla[, 1], type = "b", ylim = c(0, 17), xlab = "horizonte T (anios)", ylab = "%", main = "psi(u,T) converge a psi(u)", col = 1)
for (j in 2:3) lines(horizontes, 100 * tabla[, j], type = "b", col = j); abline(h = 100 * psi_exp(capitales), lty = 3); legend("right", paste0("u=", capitales), col = 1:3, pch = 1, bty = "n"); dev.off()

# ---------------- (E) Apoyo a repaso y debate ----------------
xl_row <- function(M, load = .3) { ced <- if (is.finite(M)) lambda * mu * exp(-M / mu) else 0; prem <- (1 + load) * ced; cnet <- c_rate - prem; ret <- lambda * mu - ced
  b <- 1 / mu; mgf <- if (is.finite(M)) function(r) b * expm1((r - b) * M) / (r - b) + exp((r - b) * M) else function(r) 1 / (1 - mu * r)
  h <- function(r) lambda * (mgf(r) - 1) - cnet * r; rs <- seq(1e-7, if (is.finite(M)) 2e-3 else 1 / mu * .999999, length.out = 20000); v <- sapply(rs, h); i <- which(v[-length(v)] < 0 & v[-1] >= 0)[1]
  R <- uniroot(h, c(rs[i], rs[i + 1]), tol = 1e-16)$root
  c(retencion = M, coste_cedido = ced, prima_reaseguro = prem, prima_neta = cnet, margen = cnet - ret, R_1e4 = R * 1e4, u_Lundberg = u_lund(R), cota_31000_pct = 100 * exp(-R * 31000)) }
cat("\nE1 Exceso de perdida (recargo del reasegurador 30%):\n"); print(round(do.call(rbind, lapply(c(1000, 2000, 3000, 5000, Inf), xl_row)), 1))
cdf_S <- function(x) { n <- 1:400; dpois(0, lambda) + sum(dpois(n, lambda) * pgamma(x, shape = n, scale = mu)) }
var995 <- uniroot(function(x) cdf_S(x) - .995, c(1000, 400000))$root
cat(sprintf("\nE3 VaR 99,5%% de S(1) = %.0f euros; neto de primas = %.0f euros (19.200 de la diapositiva)\n", var995, var995 - c_rate))
rows <- NULL; for (par in list(c("Agresiva", .1), c("Prudente", .3))) { th_ <- as.numeric(par[2]); cc <- (1 + th_) * lambda * mu; u_ <- u_exac(th_)
  for (s in c(0, .025, .05, .075, .1)) { m2 <- mu * (1 + s); the <- cc / (lambda * m2) - 1; rows <- rbind(rows, data.frame(tarifa = par[1], capital = round(u_), alza_pct = 100 * s, theta_ef_pct = round(100 * the, 2), psi_pct = round(100 * (if (the > 0) psi_exp(u_, the, m2) else 1), 2))) } }
cat("\nE4 Estres de tarifa (capital fijado en u*(theta)):\n"); print(rows, row.names = FALSE)
