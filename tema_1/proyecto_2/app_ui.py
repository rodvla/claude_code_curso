"""Streamlit dashboard for the to-do API.

Este módulo implementa la interfaz de usuario (frontend) del proyecto.
Actúa como cliente HTTP contra la API REST definida en ``src/main.py`` y
muestra las tareas en un panel interactivo con métricas, formulario de
creación y acciones por tarea (completar, reabrir, eliminar).

Requisitos de ejecución:
    1. Levantar la API en otra terminal::

         uvicorn src.main:app --port 8000

    2. Lanzar este dashboard::

         streamlit run app_ui.py --server.port 8501

Notas de diseño:
    * Se usa ``requests`` en lugar del ``httpx`` interno de Streamlit para
      mantener la lógica portable y fácil de testear fuera de Streamlit.
    * La función ``st.cache_data.clear()`` + ``st.rerun()`` se invoca tras
      cada mutación para refrescar la vista sin recargar la página entera.
    * Toda llamada de red está envuelta en ``try/except`` para mostrar un
      error legible en la UI en lugar de romper la app.
"""
from typing import Any

import requests
import streamlit as st

#: URL base de la API. Debe coincidir con el puerto donde corre ``uvicorn``.
API_BASE = "http://127.0.0.1:8000/api"

st.set_page_config(
    page_title="To-Do Dashboard",
    page_icon="✅",
    layout="wide",
)


# ---------- API helpers ----------

def api_get_all(status_filter: str | None = None) -> list[dict[str, Any]]:
    """Obtiene todas las tareas, opcionalmente filtradas por estado.

    Args:
        status_filter: ``"pending"`` o ``"done"`` para filtrar; ``None``
            para devolver todas las tareas.

    Returns:
        Lista de diccionarios con la representación de cada tarea.

    Raises:
        requests.RequestException: Si la API no responde o devuelve un
            código de error HTTP.
    """
    params = {"status": status_filter} if status_filter else None
    response = requests.get(f"{API_BASE}/todos", params=params, timeout=10)
    response.raise_for_status()
    return response.json()


def api_create(title: str, description: str | None) -> dict[str, Any]:
    """Crea una nueva tarea en la API.

    Args:
        title: Título obligatorio (1–200 caracteres).
        description: Descripción opcional; se envía como ``null`` si está vacía.

    Returns:
        Diccionario con la tarea creada, incluyendo el ``id`` asignado.
    """
    response = requests.post(
        f"{API_BASE}/todos",
        json={"title": title, "description": description or None},
        timeout=10,
    )
    response.raise_for_status()
    return response.json()


def api_update_status(todo_id: int, new_status: str) -> dict[str, Any]:
    """Actualiza únicamente el estado de una tarea (PATCH parcial).

    Args:
        todo_id: Identificador numérico de la tarea.
        new_status: Nuevo estado, debe ser ``"pending"`` o ``"done"``.

    Returns:
        Diccionario con la tarea ya actualizada.
    """
    response = requests.patch(
        f"{API_BASE}/todos/{todo_id}",
        json={"status": new_status},
        timeout=10,
    )
    response.raise_for_status()
    return response.json()


def api_delete(todo_id: int) -> None:
    """Elimina una tarea por su identificador.

    Args:
        todo_id: Identificador numérico de la tarea a eliminar.

    Raises:
        requests.HTTPError: Si la tarea no existe (404) u otro error HTTP.
    """
    response = requests.delete(f"{API_BASE}/todos/{todo_id}", timeout=10)
    response.raise_for_status()


# ---------- Sidebar ----------

with st.sidebar:
    st.header("⚙️ Filtros")
    # Selector de estado: "Todos" equivale a no enviar el parámetro ``status``.
    status_filter = st.selectbox(
        "Estado",
        options=["Todos", "pending", "done"],
        index=0,
    )
    # Botón de recarga manual: limpia la caché interna y reruns el script.
    if st.button("🔄 Recargar", use_container_width=True):
        st.cache_data.clear()
        st.rerun()


# ---------- Header + counters ----------

st.title("✅ To-Do Dashboard")
st.caption("Panel de control visual para la API de tareas (FastAPI + SQLite).")

# Bloque principal: pedimos la lista de tareas a la API. Si falla la
# conexión, mostramos un mensaje y detenemos el render con ``st.stop()``
# para evitar errores en cascada al intentar usar la lista vacía.
try:
    todos = api_get_all(None if status_filter == "Todos" else status_filter)
except requests.RequestException as exc:
    st.error(
        f"❌ No se pudo conectar con la API en {API_BASE}. "
        f"¿Está corriendo uvicorn? Detalle: {exc}"
    )
    st.stop()

# Métricas agregadas: total, pendientes y completadas.
total = len(todos)
pending = sum(1 for t in todos if t["status"] == "pending")
done = sum(1 for t in todos if t["status"] == "done")

c1, c2, c3 = st.columns(3)
c1.metric("📋 Total", total)
c2.metric("🟠 Pendientes", pending)
c3.metric("� Completadas", done)

st.divider()


# ---------- Create form ----------

# Formulario colapsable para crear tareas. ``clear_on_submit=True`` resetea
# los campos tras un envío exitoso para facilitar la creación consecutiva.
with st.expander("➕ Crear nueva tarea", expanded=False):
    with st.form("create_form", clear_on_submit=True):
        new_title = st.text_input("Título *", max_chars=200)
        new_description = st.text_area("Descripción (opcional)", max_chars=1000)
        submitted = st.form_submit_button("Crear tarea", use_container_width=True)
        if submitted:
            # Validación mínima en cliente: el backend ya exige título.
            if not new_title.strip():
                st.warning("El título es obligatorio.")
            else:
                try:
                    api_create(new_title.strip(), new_description.strip() or None)
                    st.success(f"Tarea «{new_title}» creada.")
                    st.rerun()
                except requests.RequestException as exc:
                    st.error(f"Error al crear: {exc}")


# ---------- Task table ----------

st.subheader("📝 Tareas")

if not todos:
    # Estado vacío explícito para guiar al usuario.
    st.info("No hay tareas para mostrar. ¡Crea la primera!")
else:
    # Renderizamos cada tarea como una "tarjeta" coloreada por estado,
    # con tres botones de acción a la derecha (toggle estado, eliminar).
    for todo in todos:
        is_done = todo["status"] == "done"

        # Paleta de colores por estado (verde = done, naranja = pending).
        bg_color = "#d4edda" if is_done else "#fff3cd"
        border_color = "#28a745" if is_done else "#fd7e14"
        status_label = "🟢 DONE" if is_done else "🟠 PENDING"
        text_color = "#155724" if is_done else "#856404"

        # Bloque opcional de descripción, sólo se añade si existe.
        description_html = (
            f"<div style='margin-top: 0.25rem; color: #555;'>{todo['description']}</div>"
            if todo.get("description")
            else ""
        )

        # HTML inline de la tarjeta. Se inyecta con ``unsafe_allow_html=True``
        # porque viene de valores controlados (no de input del usuario).
        card_html = f"""
        <div style="
            background-color: {bg_color};
            border-left: 5px solid {border_color};
            padding: 0.75rem 1rem;
            border-radius: 6px;
            margin-bottom: 0.5rem;
            color: {text_color};
        ">
            <strong>#{todo['id']} · {todo['title']}</strong>
            <span style="float: right;">{status_label}</span>
            {description_html}
        </div>
        """

        # Layout en 3 columnas: tarjeta (6 partes), acción de estado (1), eliminar (1).
        cols = st.columns([6, 1, 1])
        with cols[0]:
            st.markdown(card_html, unsafe_allow_html=True)
        with cols[1]:
            # El icono del botón cambia según el estado actual:
            # ↩️ si ya está hecha (reabrir), ✅ si está pendiente (completar).
            if is_done:
                if st.button("↩️", key=f"reopen_{todo['id']}", help="Marcar como pendiente"):
                    try:
                        api_update_status(todo["id"], "pending")
                        st.rerun()
                    except requests.RequestException as exc:
                        st.error(f"Error: {exc}")
            else:
                if st.button("✅", key=f"done_{todo['id']}", help="Marcar como completada"):
                    try:
                        api_update_status(todo["id"], "done")
                        st.rerun()
                    except requests.RequestException as exc:
                        st.error(f"Error: {exc}")
        with cols[2]:
            # Botón de eliminar (acción destructiva sin confirmación; el rerun
            # posterior sirve como feedback visual inmediato).
            if st.button("�️", key=f"del_{todo['id']}", help="Eliminar tarea"):
                try:
                    api_delete(todo["id"])
                    st.rerun()
                except requests.RequestException as exc:
                    st.error(f"Error: {exc}")


# ---------- Footer ----------

st.divider()
st.caption(
    f"Conectado a la API en `{API_BASE}`. "
    "Para reiniciar el servidor: Ctrl+C y vuelve a lanzar uvicorn."
)
