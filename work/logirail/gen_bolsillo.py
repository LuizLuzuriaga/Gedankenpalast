import datetime as dt
import calendar as pycal
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Rectangle

OUT = r"C:\Github\Gedankenpalast\work\logirail\calendario_bolsillo.pdf"

START = dt.date(2026, 12, 25)
END = dt.date(2027, 6, 25)

HOLIDAYS = {
    dt.date(2026, 12, 25): ("Navidad", "F"),
    dt.date(2027, 1, 1): ("Año Nuevo", "F"),
    dt.date(2027, 1, 6): ("Reyes", "F"),
    dt.date(2027, 3, 19): ("S.José", "F"),
    dt.date(2027, 3, 25): ("J.Santo", "F"),
    dt.date(2027, 3, 26): ("V.Santo", "F"),
    dt.date(2027, 5, 1): ("Trabajo", "F"),
    dt.date(2027, 5, 2): ("2 may (?)", "U"),
    dt.date(2027, 5, 15): ("S.Isidro (?)", "U"),
}

MONTHS_ES = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
             "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]

MONTHS = [(2026, 12), (2027, 1), (2027, 2), (2027, 3), (2027, 4), (2027, 5), (2027, 6)]

COL = {
    "out": "#f2f2f2",
    "off": "white",
    "wkend": "#bfe9f7",
    "hol": "#f4a6a6",
    "hol_u": "#ffd08a",
}


def cls(d):
    if d < START or d > END:
        return "out"
    if d in HOLIDAYS:
        return "hol_u" if HOLIDAYS[d][1] == "U" else "hol"
    if d.weekday() >= 5:
        return "wkend"
    return "off"


def draw_month(ax, x0, y0, w, h, year, month):
    # x0,y0 = bottom-left of the month box, w,h = size
    ax.text(x0, y0 + h - 1.2, f"{MONTHS_ES[month]} {year}", fontsize=12, weight="bold", va="top")
    cell_w = w / 7.0
    cell_h = (h - 8.0) / 6.0
    top = y0 + h - 4.5
    for i, letter in enumerate("LMXJVSD"):
        color = "#1a4f8a" if i >= 5 else "black"
        ax.text(x0 + i * cell_w + cell_w / 2, top, letter, fontsize=7.5, ha="center", va="center", color=color, weight="bold")
    weeks = pycal.Calendar(firstweekday=0).monthdatescalendar(year, month)
    for r, week in enumerate(weeks):
        for c, d in enumerate(week):
            if d.month != month:
                continue
            cx = x0 + c * cell_w
            cy = top - 1.8 - (r + 1) * cell_h
            k = cls(d)
            ax.add_patch(Rectangle((cx, cy), cell_w, cell_h, facecolor=COL[k], edgecolor="#999999", linewidth=0.4))
            tc = "#aaaaaa" if k == "out" else "black"
            ax.text(cx + 0.8, cy + cell_h - 0.8, str(d.day), fontsize=7.5, va="top", color=tc,
                    weight="bold" if k in ("hol", "hol_u") else "normal")
            if d in HOLIDAYS and k != "out":
                ax.text(cx + cell_w / 2, cy + 0.6, HOLIDAYS[d][0], fontsize=5, ha="center", va="bottom")


def page(months_subset, title, with_notes=False):
    fig = plt.figure(figsize=(8.27, 11.69))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 140)
    ax.axis("off")
    ax.text(50, 137, title, fontsize=15, weight="bold", ha="center", va="top")
    ax.text(50, 132.3, "Del 25/12/2026 al 25/06/2027 · sábados, domingos y festivos (nacionales y Madrid)",
            fontsize=8, ha="center", va="top", color="#444444")
    # 2x2 grid
    positions = [(4, 86), (52, 86), (4, 56), (52, 56)]
    for (y, m), (x0, y0) in zip(months_subset, positions):
        draw_month(ax, x0, y0, 44, 28, y, m)
    return fig, ax


def legend(ax, y):
    items = [("#bfe9f7", "Sábado o domingo (trabajo)"),
             ("#f4a6a6", "Festivo (trabajo, cobra extra)"),
             ("#ffd08a", "Festivo por confirmar"),
             ("#f2f2f2", "Fuera del periodo")]
    xs = [4, 32, 60, 84]
    for (color, label), x in zip(items, xs):
        ax.add_patch(Rectangle((x, y), 4, 3, facecolor=color, edgecolor="#999999", linewidth=0.4))
        ax.text(x + 5.5, y + 1.5, label, fontsize=7, va="center")

def total_stats():
    weekend = 0
    weekday_hol = 0
    d = START
    total = 0
    while d <= END:
        if d.weekday() >= 5:
            weekend += 1
        if d in HOLIDAYS and HOLIDAYS[d][1] == "F" and d.weekday() < 5:
            weekday_hol += 1
        if d.weekday() >= 5 or d in HOLIDAYS:
            total += 1
        d += dt.timedelta(days=1)
    return weekend, weekday_hol, total


def main():
    weekend, weekday_hol, total = total_stats()
    with PdfPages(OUT) as pdf:
        # Page 1: Dec, Jan, Feb, Mar
        fig, ax = page(list(zip([2026, 2027, 2027, 2027], [12, 1, 2, 3])),
                       "Calendario de trabajo LogiRail")
        legend(ax, 6)
        pdf.savefig(fig)
        plt.close(fig)

        # Page 2: Apr, May, Jun + notes
        fig, ax = page(list(zip([2027, 2027, 2027, 2027], [4, 5, 6, 7]))[:3],
                       "Calendario de trabajo LogiRail (cont.)")
        ax.set_ylim(0, 140)
        notes = [
            f"Total días de trabajo: {total}  (sáb./dom.: {weekend} · festivos entre semana: {weekday_hol})",
            "Festivos entre semana: 25/12 (Navidad), 1/1 (Año Nuevo), 6/1 (Reyes),",
            "19/3 (San José, Madrid), 25/3 (Jueves Santo, Madrid), 26/3 (Viernes Santo).",
            "Festivos por confirmar: 2/5 (domingo, Madrid) y 15/5 (sábado, San Isidro, local).",
            "1/5 (sábado, Trabajo) es festivo nacional.",
            "Dinero: 620 € netos + 40-50 € por festivo (según tu compañero, el extra se cobra al mes siguiente).",
            "Antes de planificar, confirma las fechas en el BOE y el BOCM (Decreto 82/2026).",
        ]
        y = 38
        ax.text(6, y + 4, "Resumen", fontsize=11, weight="bold", va="center")
        for line in notes:
            ax.text(6, y, line, fontsize=8.2, va="center")
            y -= 3.4
        legend(ax, 6)
        pdf.savefig(fig)
        plt.close(fig)
    print("written", OUT)
    print("weekend", weekend, "weekday_hol", weekday_hol, "total", total)


if __name__ == "__main__":
    main()



