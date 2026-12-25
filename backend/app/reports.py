"""Builds report files from a query result."""
import csv
import io

from fpdf import FPDF
from fpdf.fonts import FontFace
from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter

from app.db.app_db import india_now
from app.config import BACKEND_DIR
from app.results import format_value, label_column

FONTS = BACKEND_DIR / "assets" / "fonts"
GREEN, INK, GREY = (15, 143, 95), (20, 28, 24), (85, 97, 91)
PALE, LINE = (246, 247, 247), (223, 227, 225)
PDF_TABLE_ROWS = 100
# Rupees are grouped as lakh and crore.
EXCEL_MONEY = {
    "USD": "$#,##0.00",
    "INR": r'[>=10000000]"₹"##\,##\,##\,##0.00;[>=100000]"₹"##\,##\,##0.00;"₹"#,##0.00',
}


def safe_cell(value: object) -> object:
    """Stop Excel from running text that looks like a formula."""
    if isinstance(value, str) and value.startswith(("=", "+", "-", "@", "\t", "\r")):
        return f"'{value}"
    return value


def make_csv(columns: list[str], rows: list[list]) -> bytes:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(columns)
    writer.writerows([safe_cell(value) for value in row] for row in rows)
    return output.getvalue().encode("utf-8-sig")  # The mark tells Excel this is UTF-8.


def make_excel(answer: dict, author: str) -> bytes:
    """Two sheets: the result with its chart, and where the result came from."""
    book = Workbook()
    sheet = book.active
    sheet.title = "Result"
    sheet.append([label_column(name) for name in answer["columns"]])
    for row in answer["rows"]:
        sheet.append([safe_cell(value) for value in row])

    for cell in sheet[1]:
        cell.font = Font(bold=True)
    sheet.freeze_panes = "A2"
    for index, kind in enumerate(answer["formats"], start=1):
        letter = get_column_letter(index)
        longest = max((len(str(cell.value or "")) for cell in sheet[letter]), default=10)
        sheet.column_dimensions[letter].width = min(max(longest + 3, 12), 60)
        if kind in EXCEL_MONEY:
            for cell in sheet[letter][1:]:
                cell.number_format = EXCEL_MONEY[kind]
    _add_excel_chart(sheet, answer)

    about = book.create_sheet("About")
    for name, value in (
        ("Question", answer["question"]),
        ("Answer", answer["summary"]),
        ("SQL", answer["sql"]),
        ("Made by", author),
    ):
        about.append([name, safe_cell(value)])
    about.column_dimensions["B"].width = 100

    output = io.BytesIO()
    book.save(output)
    return output.getvalue()


def _add_excel_chart(sheet, answer: dict) -> None:
    chart_data = answer["chart"]
    if chart_data is None or chart_data["type"] == "number":
        return
    chart = LineChart() if chart_data["type"] == "line" else BarChart()
    last_row = len(chart_data["rows"]) + 1
    measure = max(i for i, kind in enumerate(answer["formats"], start=1) if kind != "text")
    label = answer["formats"].index("text") + 1
    chart.title = answer["title"]
    chart.legend = None
    chart.add_data(Reference(sheet, measure, 1, measure, last_row), titles_from_data=True)
    chart.set_categories(Reference(sheet, label, 2, label, last_row))
    sheet.add_chart(chart, f"{get_column_letter(len(answer['columns']) + 2)}2")


def make_pdf(
    answer: dict, author: str, *, show_sql: bool, show_chart: bool, show_table: bool
) -> bytes:
    pdf = _new_pdf()
    _write(pdf, answer["title"] or answer["question"], size=20, bold=True)
    today = f"{india_now():%d %B %Y}"
    _write(pdf, f"Made by {author} with QueryAI on {today}", size=9, color=GREY)
    pdf.ln(5)
    _write(pdf, answer["question"], size=11, color=GREY)
    _write(pdf, answer["summary"], size=13, bold=True)
    pdf.ln(4)
    if show_chart and answer["chart"]:
        _draw_chart(pdf, answer["chart"])
    if show_table and answer["rows"]:
        _draw_table(pdf, answer)
    if show_sql:
        _write(pdf, "SQL", size=11, bold=True)
        pdf.set_font("GeistMono", size=8.5)
        pdf.set_fill_color(*PALE)
        pdf.multi_cell(0, 5, answer["sql"], fill=True, padding=3, new_x="LMARGIN", new_y="NEXT")
    return bytes(pdf.output())


def _new_pdf() -> FPDF:
    pdf = FPDF()
    pdf.set_margins(18, 18)
    pdf.add_font("Geist", "", FONTS / "Geist-Regular.ttf")
    pdf.add_font("Geist", "B", FONTS / "Geist-SemiBold.ttf")
    pdf.add_font("GeistMono", "", FONTS / "GeistMono-Regular.ttf")
    # Letters such as the "š" in Central European names are in a second file.
    pdf.add_font("GeistExt", "", FONTS / "GeistExt-Regular.ttf")
    pdf.add_font("GeistExt", "B", FONTS / "GeistExt-SemiBold.ttf")
    pdf.set_fallback_fonts(["GeistExt"], exact_match=False)
    pdf.add_page()
    return pdf


def _write(pdf: FPDF, text: str, size: float, bold: bool = False, color: tuple = INK) -> None:
    pdf.set_font("Geist", "B" if bold else "", size)
    pdf.set_text_color(*color)
    pdf.multi_cell(0, size * 0.5, text, new_x="LMARGIN", new_y="NEXT")
    pdf.ln(1)
    pdf.set_text_color(*INK)


def _draw_chart(pdf: FPDF, chart: dict) -> None:
    """Horizontal bars. They print well and fit names of any length."""
    if chart["type"] == "number":
        value = format_value(chart["rows"][0]["value"], chart["format"])
        _write(pdf, value, size=36, bold=True, color=GREEN)
        pdf.ln(4)
        return

    name_width, value_width, bar_height, row_height = 45, 24, 3.6, 6.5
    bar_space = pdf.epw - name_width - value_width
    highest = max((row["value"] for row in chart["rows"]), default=0) or 1
    pdf.set_font("Geist", size=9)
    pdf.set_fill_color(*GREEN)
    for row in chart["rows"]:
        if pdf.will_page_break(row_height):
            pdf.add_page()
        name = _shorten(pdf, row["name"], name_width - 4)
        top = pdf.get_y()
        pdf.cell(name_width, row_height, name)
        width = max(row["value"], 0) / highest * bar_space
        pdf.rect(pdf.l_margin + name_width, top + 1.4, width, bar_height, style="F")
        pdf.set_x(pdf.l_margin + name_width + bar_space)
        value = format_value(row["value"], chart["format"])
        pdf.cell(value_width, row_height, value, align="R", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)


def _shorten(pdf: FPDF, text: str, width: float) -> str:
    if pdf.get_string_width(text) <= width:
        return text
    while text and pdf.get_string_width(f"{text}...") > width:
        text = text[:-1]
    return f"{text.rstrip()}..."


def _draw_table(pdf: FPDF, answer: dict) -> None:
    formats, rows = answer["formats"], answer["rows"]
    pdf.set_font("Geist", size=9)
    pdf.set_fill_color(255)
    pdf.set_draw_color(*LINE)
    align = tuple("LEFT" if kind == "text" else "RIGHT" for kind in formats)
    heading = FontFace(emphasis="BOLD", fill_color=PALE)
    with pdf.table(
        text_align=align,
        headings_style=heading,
        borders_layout="HORIZONTAL_LINES",
        line_height=6,
    ) as table:
        table.row([label_column(name) for name in answer["columns"]])
        for row in rows[:PDF_TABLE_ROWS]:
            table.row([format_value(v, kind) for v, kind in zip(row, formats, strict=True)])
    if len(rows) > PDF_TABLE_ROWS or answer["truncated"]:
        note = f"The first {min(len(rows), PDF_TABLE_ROWS)} rows. Download Excel or CSV for more."
        _write(pdf, note, size=9, color=GREY)
    pdf.ln(5)
