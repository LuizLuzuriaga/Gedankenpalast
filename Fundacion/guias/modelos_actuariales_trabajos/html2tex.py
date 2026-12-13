r"""Convierte el HTML restringido de las respuestas (p, ul/ol/li, table.mini, b/i/code, math \( \) y \[ \]) en LaTeX."""
import re, html
from html.parser import HTMLParser

SYM = {"€": r"\euro{}", "→": r"$\to$", "←": r"$\leftarrow$", "≈": r"$\approx$", "≤": r"$\le$", "≥": r"$\ge$", "×": r"$\times$", "·": r"$\cdot$", "−": "-", "∞": r"$\infty$", "√": r"$\sqrt{}$",
       "Δ": r"$\Delta$", "σ": r"$\sigma$", "λ": r"$\lambda$", "θ": r"$\theta$", "α": r"$\alpha$", "β": r"$\beta$", "μ": r"$\mu$", "ν": r"$\nu$", "ρ": r"$\rho$", "τ": r"$\tau$", "ξ": r"$\xi$", "ε": r"$\varepsilon$", "γ": r"$\gamma$", "δ": r"$\delta$", "φ": r"$\varphi$", "π": r"$\pi$", "Σ": r"$\Sigma$", "ψ": r"$\psi$", "ω": r"$\omega$", "κ": r"$\kappa$",
       "²": r"$^2$", "³": r"$^3$", "₀": r"$_0$", "₁": r"$_1$", "₂": r"$_2$", "∑": r"$\sum$", "≠": r"$\ne$", "ˆ": "", "½": r"$\frac12$", "…": r"\ldots{}", "–": "--", "—": "---", "\u202f": " ", "\u00a0": "~", "⁻": r"$^{-}$",
       "¿": r"\textquestiondown{}", "¡": r"\textexclamdown{}", "«": r"\guillemotleft{}", "»": r"\guillemotright{}", "°": r"$^\circ$", "✓": r"\checkmark{}", "↑": r"$\uparrow$", "↓": r"$\downarrow$", "ª": r"\textordfeminine{}", "º": r"\textordmasculine{}",
       "⁴": r"$^4$", "⁵": r"$^5$", "⁶": r"$^6$", "⁸": r"$^8$", "⁹": r"$^9$", "¹": r"$^1$", "⁰": r"$^0$", "⁷": r"$^7$", "ₜ": r"$_t$", "∫": r"$\int$"}
def esc(t):
    t = t.replace("\\", r"\textbackslash{}")
    for a, b in (("&", r"\&"), ("%", r"\%"), ("#", r"\#"), ("_", r"\_"), ("{", r"\{"), ("}", r"\}"), ("^", r"\^{}"), ("~", r"\textasciitilde{}")): t = t.replace(a, b)
    t = re.sub(r"10([⁻]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)", lambda m: "$10^{" + ("-" if m.group(1) else "") + m.group(2).translate(str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹", "0123456789")) + "}$", t)
    return "".join(SYM.get(ch, ch) for ch in t)

class P(HTMLParser):
    def __init__(self, maths):
        super().__init__(convert_charrefs=True); self.out = []; self.maths = maths; self.stack = []; self.tbl = None; self.cell = None
    def w(self, s):
        (self.cell if self.cell is not None else self.out).append(s)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "p": self.w("\n\n")
        elif tag in ("b", "strong"): self.w(r"\textbf{")
        elif tag in ("i", "em"): self.w(r"\emph{")
        elif tag == "code": self.w(r"\texttt{")
        elif tag == "br": self.w("\n\n")
        elif tag == "ul": self.w("\n\\begin{itemize}[leftmargin=*,itemsep=2pt]\n"); self.stack.append("itemize")
        elif tag == "ol": self.w("\n\\begin{enumerate}[leftmargin=*,itemsep=2pt]\n"); self.stack.append("enumerate")
        elif tag == "li": self.w("\\item ")
        elif tag == "table": self.tbl = []
        elif tag == "tr": self.tbl.append([])
        elif tag in ("td", "th"): self.cell = []; self.span = int(a.get("colspan", 1)); self.head = tag == "th"
        elif tag == "div" and "callout" in a.get("class", ""): self.w("\n\n")
        elif tag == "h4": self.w("\n\n\\textbf{")
    def handle_endtag(self, tag):
        if tag in ("b", "strong", "i", "em", "code", "h4"): self.w("}" + ("\n\n" if tag == "h4" else ""))
        elif tag in ("ul", "ol"): self.w(f"\\end{{{self.stack.pop()}}}\n")
        elif tag == "li": self.w("\n")
        elif tag in ("td", "th"): self.tbl[-1].append(("".join(self.cell), self.span, self.head)); self.cell = None
        elif tag == "table":
            rows = self.tbl; n = max(sum(c[1] for c in r) for r in rows)
            o = ["\n\\begin{center}\\small\n\\begin{tabularx}{\\textwidth}{" + ">{\\raggedright\\arraybackslash}X" * n + "}\n\\toprule\n"]
            for k, r in enumerate(rows):
                cells = [(("\\textbf{" + t + "}") if h else t) if sp == 1 else f"\\multicolumn{{{sp}}}{{>{{\\raggedright\\arraybackslash}}X}}{{{t}}}" for t, sp, h in r]
                o.append(" & ".join(cells) + " \\\\\n")
                if k == 0 and r and r[0][2]: o.append("\\midrule\n")
            o.append("\\bottomrule\n\\end{tabularx}\n\\end{center}\n"); self.tbl = None; self.w("".join(o))
    def handle_data(self, d):
        if d.strip() == "" and self.cell is None and not self.out: return
        self.w(esc(d).replace("\n", " "))

def h2t(s):
    maths = []
    def keep(m):
        body = html.unescape(m.group(1)); maths.append(body); return f"@@M{len(maths)-1}@@"
    s2 = re.sub(r"\\\((.*?)\\\)", lambda m: keep(m).replace("@@M", "@@I"), s, flags=re.S)
    s2 = re.sub(r"\\\[(.*?)\\\]", lambda m: keep(m).replace("@@M", "@@D"), s2, flags=re.S)
    p = P(maths); p.feed(s2); txt = "".join(p.out)
    txt = re.sub(r"@@I(\d+)@@", lambda m: "$" + maths[int(m.group(1))].strip() + "$", txt)
    txt = re.sub(r"@@D(\d+)@@", lambda m: "\n\\[" + maths[int(m.group(1))].strip() + "\\]\n", txt)
    txt = re.sub(r"@@M(\d+)@@", lambda m: "$" + maths[int(m.group(1))].strip() + "$", txt)
    return re.sub(r"\n{3,}", "\n\n", txt).strip() + "\n"
