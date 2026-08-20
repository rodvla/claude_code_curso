"""Interfaz web Streamlit para la calculadora."""

import streamlit as st
from src.calculator import add, subtract, multiply, divide

st.set_page_config(page_title="Calculadora", page_icon="🧮")

st.title("� Calculadora Simple")
st.write("Una calculadora básica con interfaz web usando Streamlit.")

# Campos de entrada
col1, col2 = st.columns(2)
with col1:
    a = st.number_input("Primer número", value=0.0, step=1.0, format="%.2f")
with col2:
    b = st.number_input("Segundo número", value=0.0, step=1.0, format="%.2f")

st.divider()

# Botones de operaciones
st.subheader("Operaciones")
col1, col2, col3, col4 = st.columns(4)

resultado = None
operacion = None

with col1:
    if st.button("➕ Sumar", use_container_width=True):
        resultado = add(a, b)
        operacion = "Suma"
with col2:
    if st.button("� Restar", use_container_width=True):
        resultado = subtract(a, b)
        operacion = "Resta"
with col3:
    if st.button("✖️ Multiplicar", use_container_width=True):
        resultado = multiply(a, b)
        operacion = "Multiplicación"
with col4:
    if st.button("➗ Dividir", use_container_width=True):
        try:
            resultado = divide(a, b)
            operacion = "División"
        except ValueError as e:
            st.error(f"⚠️ {e}")

# Mostrar resultado en grande
if resultado is not None and operacion is not None:
    st.divider()
    st.markdown(f"### {operacion}")
    st.markdown(
        f"<h1 style='text-align: center; color: #4CAF50; font-size: 4em;'>{resultado}</h1>",
        unsafe_allow_html=True,
    )

st.divider()
st.caption("Proyecto del curso de Claude Code - Tema 1")
