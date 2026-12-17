"""
DemandWise - Streamlit Cloud entry point.
Displays the newest HTML/CSS/JavaScript frontend.
"""
from pathlib import Path
import base64
import mimetypes
import re

import streamlit as st
import streamlit.components.v1 as components

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

st.set_page_config(
    page_title="DemandWise",
    page_icon=str(BASE_DIR / "assets" / "icon.png"),
    layout="wide",
    initial_sidebar_state="collapsed",
)

def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"

def build_frontend_document() -> str:
    html_path = FRONTEND_DIR / "index.html"
    if not html_path.exists():
        raise FileNotFoundError(f"Frontend tidak ditemukan: {html_path}")
    html = html_path.read_text(encoding="utf-8")

    def inline_css(match):
        rel = match.group(1)
        asset = (FRONTEND_DIR / rel).resolve()
        if not asset.is_file() or FRONTEND_DIR.resolve() not in asset.parents:
            return ""
        return "<style>\n" + asset.read_text(encoding="utf-8") + "\n</style>"

    html = re.sub(
        r"""<link\s+rel=["']stylesheet["']\s+href=["']([^"']+)["']\s*/?>""",
        inline_css, html, flags=re.IGNORECASE
    )

    def replace_asset_attr(match):
        attr, rel = match.group(1), match.group(2)
        asset = (FRONTEND_DIR / rel).resolve()
        if not asset.is_file() or FRONTEND_DIR.resolve() not in asset.parents:
            return match.group(0)
        return f'{attr}="{data_uri(asset)}"'

    html = re.sub(
        r"""(src|href)=["'](assets/[^"']+)["']""",
        replace_asset_attr, html, flags=re.IGNORECASE
    )

    def inline_script(match):
        rel = match.group(1)
        asset = (FRONTEND_DIR / rel).resolve()
        if not asset.is_file() or FRONTEND_DIR.resolve() not in asset.parents:
            return f"<!-- Script tidak ditemukan: {rel} -->"
        return "<script>\n" + asset.read_text(encoding="utf-8") + "\n</script>"

    html = re.sub(
        r"""<script\s+src=["']([^"']+)["']\s*></script>""",
        inline_script, html, flags=re.IGNORECASE
    )
    return html

st.markdown(
    """
    <style>
      [data-testid="stHeader"], [data-testid="stToolbar"],
      [data-testid="stDecoration"], footer {display:none !important;}
      html, body, [data-testid="stAppViewContainer"], .main, .block-container {
        margin:0 !important;
        padding:0 !important;
        max-width:100% !important;
        height:100vh !important;
        overflow:hidden !important;
      }
      [data-testid="stAppViewContainer"] iframe {
        position:fixed !important;
        inset:0 !important;
        width:100vw !important;
        height:100vh !important;
        border:0 !important;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

try:
    components.html(build_frontend_document(), height=760, scrolling=False)
except Exception as exc:
    st.error("Frontend DemandWise belum dapat dimuat.")
    st.exception(exc)
