# =====================================================================
# Tema 7 - Convolucion avanzada, ESG y test de estres
# Ejercicio practico en R (base R) - Luiz Luzuriaga
# Master en Ciencias Actuariales y Financieras - Matematica Actuarial de la
# Estabilidad y Solvencia de la Actividad Aseguradora
# Contenido: (A) FFT, aliasing y cartera heterogenea, (B) reaseguro SL y XL y coste-beneficio,
# (C) ESG: Vasicek bajo Q y P, martingala, (D) rescate dinamico y BEL, (E) test de estres y reverse stress.
# curva_eiopa.csv: curva spot reconstruida (Nelson-Siegel) con los datos de las diapositivas.
# =====================================================================
lambda <- 1200; alpha <- 2; theta <- 450
fft_agregada <- function(h, m, lambda, alpha, theta, d = NULL) {
  x  <- seq(0, (m - 1) * h, by = h)
  fx <- diff(c(0, pgamma(x + h / 2, shape = alpha, scale = theta)))
  if (!is.null(d)) { i <- which(x >= d)[1]; fx[i] <- sum(fx[i:m]); fx[(i + 1):m] <- 0 }
  gS <- Re(fft(exp(lambda * (fft(fx) - 1)), inverse = TRUE)) / m
  list(x = x, g = gS, F = cumsum(gS)) }
resumen <- function(r, p = 0.995) { VaR <- r$x[which(r$F >= p)[1]]; mu <- sum(r$x * r$g)
  c(VaR = VaR, media = mu, sd = sqrt(sum(r$x^2 * r$g) - mu^2), TVaR = sum((r$x * r$g)[r$x >= VaR]) / sum(r$g[r$x >= VaR])) }
base <- fft_agregada(50, 32768, lambda, alpha, theta); rb <- resumen(base)
cat("Caso base (m=32.768, h=50, m*h = 1,64 M):\n"); print(round(rb))
mu_ex <- lambda * alpha * theta; sd_ex <- sqrt(lambda * alpha * (alpha + 1) * theta^2)
cat(sprintf("momentos exactos: E = %.0f  sd = %.0f;  Normal VaR 99,5%% = %.0f\n", mu_ex, sd_ex, mu_ex + qnorm(.995) * sd_ex))
cat("\nExperimento de aliasing (VaR 99,5% segun h y m):\n")
al <- t(sapply(list(c(50, 8192), c(50, 16384), c(50, 32768), c(50, 65536), c(25, 32768), c(100, 16384), c(200, 8192), c(400, 4096)),
  function(p) { v <- resumen(fft_agregada(p[1], p[2], lambda, alpha, theta))[["VaR"]]; c(h = p[1], m = p[2], mh_M = p[1] * p[2] / 1e6, VaR = v, error_pct = 100 * (v / rb[["VaR"]] - 1)) }))
print(round(al, 3))
cat("\nSubdesbordamiento de Panjer: exp(-745) =", exp(-745), " exp(-1200) =", exp(-1200), "\n")
# cartera heterogenea
seg <- data.frame(n = c(4000, 3000, 1500, 500), q = c(.001, .002, .004, .010), c = c(50, 100, 200, 500)); hk <- 50; mk <- 2^14; r <- 0:(mk - 1); z <- exp(-2i * pi * r / mk)
gh <- rep(1 + 0i, mk); for (j in 1:4) gh <- gh * (1 - seg$q[j] + seg$q[j] * z^(seg$c[j] / hk))^seg$n[j]
g_h <- Re(fft(gh, inverse = TRUE)) / mk; xh <- (0:(mk - 1)) * hk; Fh <- cumsum(g_h); mu_h <- sum(xh * g_h); sd_h <- sqrt(sum(xh^2 * g_h) - mu_h^2)
VaRh <- xh[which(Fh >= .995)[1]]; sel <- xh >= VaRh; mu_e <- sum(seg$n * seg$q * seg$c); sd_e <- sqrt(sum(seg$n * seg$q * (1 - seg$q) * seg$c^2))
cat(sprintf("\nCartera heterogenea (k euros): E = %.0f (exacta %.0f)  sigma = %.1f (exacta %.1f)  VaR99,5 = %.0f  TVaR = %.0f  asimetria = %.2f  Normal VaR = %.0f\n",
  mu_h, mu_e, sd_h, sd_e, VaRh, sum((xh * g_h)[sel]) / sum(g_h[sel]), sum((xh - mu_h)^3 * g_h) / sd_h^3, mu_e + qnorm(.995) * sd_e))

# ---------------- (B) Reaseguro ----------------
D <- 1.1e6; d <- 2000
E_ced_SL <- sum(pmax(base$x - D, 0) * base$g); cap_sin <- rb[["VaR"]] - rb[["media"]]; E_ret_SL <- rb[["media"]] - E_ced_SL; cap_SL <- min(rb[["VaR"]], D) - E_ret_SL
rx <- resumen(fft_agregada(50, 32768, lambda, alpha, theta, d = d)); E_ced_XL <- rb[["media"]] - rx[["media"]]; cap_XL <- rx[["VaR"]] - rx[["media"]]
cat(sprintf("\nStop-Loss D=1,1M: VaR ret = %.0f (%.2f%%)  E ced = %.0f  capital = %.0f\n", min(rb[["VaR"]], D), 100 * (min(rb[["VaR"]], D) / rb[["VaR"]] - 1), E_ced_SL, cap_SL))
cat(sprintf("XL d=2.000: VaR ret = %.0f (%.2f%%)  E ret = %.0f  sd = %.0f  capital = %.0f\n", rx[["VaR"]], 100 * (rx[["VaR"]] / rb[["VaR"]] - 1), rx[["media"]], rx[["sd"]], cap_XL))
carga <- .25; ck <- .06
cb <- rbind("Stop-Loss" = c(lib = cap_sin - cap_SL, ced = E_ced_SL), "XL" = c(lib = cap_sin - cap_XL, ced = E_ced_XL))
cb <- cbind(cb, sobreprecio = carga * cb[, "ced"], ahorro = ck * cb[, "lib"], neto = ck * cb[, "lib"] - carga * cb[, "ced"], por_euro = cb[, "lib"] / (carga * cb[, "ced"]))
cat("\nCoste-beneficio (carga 25%, coste del capital 6%):\n"); print(round(cb, 2))
# estres de siniestralidad
cat("\nEstres de siniestralidad:\n")
es <- t(sapply(list(c("Base", 1200, 450), c("Sev+10", 1200, 495), c("Frec+10", 1320, 450), c("Ambas", 1320, 495)), function(p) { l <- as.numeric(p[2]); t_ <- as.numeric(p[3])
  rr <- resumen(fft_agregada(50, 32768, l, alpha, t_)); xx <- resumen(fft_agregada(50, 32768, l, alpha, t_, d = d)); c(VaR = rr[["VaR"]], dVaR_pct = 100 * (rr[["VaR"]] / rb[["VaR"]] - 1), capital = rr[["VaR"]] - rr[["media"]], VaR_SL = min(rr[["VaR"]], D), VaR_XL = xx[["VaR"]]) }))
rownames(es) <- c("Base", "Severidad +10%", "Frecuencia +10%", "Ambas"); print(round(es, 1))

# ---------------- (C) ESG: Vasicek ----------------
eiopa <- read.csv("curva_eiopa.csv"); P_mkt <- (1 + eiopa$tipo_spot)^(-eiopa$plazo)
r0 <- 0.025; a <- 0.15; sigma <- 0.01
f_inf <- log(P_mkt[29] / P_mkt[30]); b_Q <- f_inf + sigma^2 / (2 * a^2)
precio_vasicek <- function(T, r0, a, b, sigma) { B <- (1 - exp(-a * T)) / a; exp((B - T) * (b - sigma^2 / (2 * a^2)) - sigma^2 * B^2 / (4 * a) - B * r0) }
P_mod <- precio_vasicek(eiopa$plazo, r0, a, b_Q, sigma)
cat(sprintf("\nb = f_inf + sigma^2/(2a^2) = %.5f  (3,72%%);  P(0,1)=%.4f P(0,5)=%.4f P(0,10)=%.4f\n", b_Q, P_mkt[1], P_mkt[5], P_mkt[10]))
cat("Vasicek frente al mercado en T=1,5,10 (%):", round(100 * (P_mod / P_mkt - 1)[c(1, 5, 10)], 2), "\n")
lambda_rp <- 0.10; b_P <- b_Q - lambda_rp * sigma / a; cat(sprintf("b_P = %.2f%%\n", 100 * b_P))
set.seed(123); dt_h <- 1 / 12; n_h <- 360; beta_v <- exp(-a * dt_h); sd_v <- sigma * sqrt((1 - beta_v^2) / (2 * a))
r_hist <- numeric(n_h + 1); r_hist[1] <- b_P; for (t in 1:n_h) r_hist[t + 1] <- b_P + (r_hist[t] - b_P) * beta_v + sd_v * rnorm(1)
aj <- lm(r_hist[-1] ~ r_hist[-(n_h + 1)]); beta <- coef(aj)[2]; a_hat <- -log(beta) / dt_h; b_P_hat <- coef(aj)[1] / (1 - beta)
cat(sprintf("AR(1): a_hat = %.2f  b_P_hat = %.2f%% (diapositiva: 0,51 | 3,50%%)\n", a_hat, 100 * b_P_hat))
n_sim <- 1000; n_steps <- 120; dt <- 1 / 12; Z <- matrix(rnorm(n_sim * n_steps), n_sim, n_steps)
simular_vasicek <- function(r0, a, b, sigma, Z, dt) { r <- matrix(r0, nrow(Z), ncol(Z) + 1); for (t in 1:ncol(Z)) r[, t + 1] <- r[, t] + a * (b - r[, t]) * dt + sigma * sqrt(dt) * Z[, t]; r }
esc_RN <- simular_vasicek(r0, a, b_Q, sigma, Z, dt); esc_RW <- simular_vasicek(r0, a, b_P, sigma, Z, dt)
DF_RN <- exp(-dt * t(apply(esc_RN[, -(n_steps + 1)], 1, cumsum))); plazos <- c(1, 5, 10)
cat("\nTest de martingala (plazo | mercado | Vasicek cerrada | DF medio RN):\n"); print(round(cbind(plazos, P_mkt[plazos], P_mod[plazos], colMeans(DF_RN)[12 * plazos]), 4))
cat("\nEfecto embudo (tipo corto %, RN) percentiles 5/50/95:\n"); print(round(100 * sapply(c(12, 36, 60, 84, 120), function(m) quantile(esc_RN[, m + 1], c(.05, .5, .95))), 2))
cat("\nTipo medio RN frente a RW (%) a 1, 5, 10 anios:\n"); print(round(100 * rbind(RN = colMeans(esc_RN)[c(13, 61, 121)], RW = colMeans(esc_RW)[c(13, 61, 121)]), 2))
png("t7_R_tipos.png", 1500, 700, res = 150); par(mfrow = c(1, 2), mar = c(4, 4, 3, 1)); tq <- (0:n_steps) * dt
plot(tq, 100 * apply(esc_RN, 2, quantile, .95), type = "l", col = "#B03A2E", ylim = c(0, 7), xlab = "anios", ylab = "% tipo corto", main = "Efecto embudo (RN)")
lines(tq, 100 * apply(esc_RN, 2, quantile, .5)); lines(tq, 100 * apply(esc_RN, 2, quantile, .05), col = "#1559A6"); lines(tq, 100 * colMeans(esc_RW), lty = 3, col = "#9A5B12")
plot(eiopa$plazo, P_mkt, type = "l", xlab = "plazo", ylab = "P(0,T)", main = "Vasicek frente al mercado"); lines(eiopa$plazo, P_mod, lty = 2, col = "#B03A2E"); dev.off()

# ---------------- (D) Rescate dinamico y BEL ----------------
set.seed(2026)
simular <- function(n, b, r0, n_steps = 120, dt = 1 / 12, shift = 0, sig = sigma) { r <- matrix(r0 + shift, n, n_steps + 1); for (t in 1:n_steps) r[, t + 1] <- r[, t] + a * ((b + shift) - r[, t]) * dt + sig * sqrt(dt) * rnorm(n); r }
rQ <- simular(10000, b_Q, r0)
N0 <- 10000; prima <- 10000; g <- 0.02; n_anios <- 10; q_base <- 0.03; k <- 3; m <- 0.005; q_max <- 0.40; VC <- prima * (1 + g)^(0:n_anios)
BEL <- function(r, modo = "dinamico", q_fijo = q_base, mult = 1, rescate_masivo = 0) {
  n <- nrow(r); dt <- 1 / 12; DF <- exp(-dt * t(apply(r[, -ncol(r)], 1, cumsum))); vivas <- rep(N0, n); vp <- numeric(n); q_medio <- 0
  for (t in 1:n_anios) { r_t <- r[, 12 * t + 1]; q <- if (modo == "dinamico") pmin(q_base + k * pmax(r_t - g - m, 0), q_max) else rep(q_fijo, n)
    q <- pmin(q * mult, 1); if (t == 1) q <- 1 - (1 - q) * (1 - rescate_masivo); q_medio <- q_medio + mean(q) / n_anios
    vp <- vp + vivas * q * VC[t + 1] * DF[, 12 * t]; vivas <- vivas * (1 - q) }
  vp <- vp + vivas * VC[n_anios + 1] * DF[, 12 * n_anios]; c(BEL = mean(vp) / 1e6, q_medio = q_medio) }
din <- BEL(rQ, "dinamico"); est0 <- BEL(rQ, "estatico", q_base); estE <- BEL(rQ, "estatico", din[["q_medio"]])
cat(sprintf("\nBEL dinamico = %.2f (q medio %.2f%%) | estatico q_base = %.2f | estatico mismo q medio = %.2f\n", din[["BEL"]], 100 * din[["q_medio"]], est0[["BEL"]], estE[["BEL"]]))
cat(sprintf("efecto volumen = %+.2f  efecto timing = %+.2f  opcion total = %+.2f M euros\n", estE[["BEL"]] - est0[["BEL"]], din[["BEL"]] - estE[["BEL"]], din[["BEL"]] - est0[["BEL"]]))
# ---------------- (E) Estres Vida ----------------
base_bel <- din[["BEL"]]
res <- c("Tipos -100 pb" = BEL({ set.seed(2026); simular(10000, b_Q, r0, shift = -.01) })[["BEL"]] - base_bel, "Tipos +100 pb" = BEL({ set.seed(2026); simular(10000, b_Q, r0, shift = .01) })[["BEL"]] - base_bel,
         "Lapse x1,5" = BEL(rQ, mult = 1.5)[["BEL"]] - base_bel, "Lapse x0,5" = BEL(rQ, mult = .5)[["BEL"]] - base_bel, "Rescate masivo 40%" = BEL(rQ, rescate_masivo = .4)[["BEL"]] - base_bel)
cat("\nDelta BEL frente a la base (M euros) y %:\n"); print(round(cbind(dBEL = res, pct = 100 * res / base_bel), 2))
cat(sprintf("SCR de rescate del modelo = %.2f M euros\n", max(res[["Lapse x1,5"]], res[["Lapse x0,5"]], res[["Rescate masivo 40%"]], 0)))
desp <- c(-200, -150, -100, -50, 0, 50, 100); dB <- sapply(desp, function(d_) 100 * (BEL({ set.seed(2026); simular(10000, b_Q, r0, shift = d_ / 1e4) })[["BEL"]] / base_bel - 1)); names(dB) <- desp
cat("\nReverse stress: delta BEL (%) segun el desplazamiento de la curva (pb):\n"); print(round(dB, 2))
xr <- approx(dB[c("-150", "-100")], c(-150, -100), xout = 10)$y; cat(sprintf("desplazamiento que eleva el BEL un 10%% = %.0f pb\n", xr))
png("t7_R_estres.png", 1500, 700, res = 150); par(mfrow = c(1, 2), mar = c(4, 9, 3, 1)); barplot(res, horiz = TRUE, las = 1, col = ifelse(res > 0, "#B03A2E", "#1559A6"), main = "Delta BEL (M euros)")
par(mar = c(4, 4, 3, 1)); plot(desp, dB, type = "b", xlab = "pb", ylab = "Delta BEL %", main = "Reverse stress"); abline(h = 10, lty = 2, col = "#B03A2E"); dev.off()
