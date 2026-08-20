# Automatiza360 — Landing Page

Landing page premium orientada a conversión para Automatiza360, construida con **React + Vite**.

## 🚀 Cómo levantarla en local

```bash
npm install
npm run dev
```

La landing se abrirá automáticamente en `http://localhost:5173`.

## 📁 Estructura

```
src/
├── App.jsx               # Layout principal (compone todas las secciones)
├── main.jsx              # Entry point
├── index.css             # Design tokens + estilos (único archivo CSS)
└── components/
    ├── Navbar.jsx
    ├── Hero.jsx
    ├── Metrics.jsx
    ├── Problems.jsx
    ├── Benefits.jsx
    ├── HowItWorks.jsx
    ├── UseCases.jsx
    ├── Testimonials.jsx
    ├── FAQ.jsx
    ├── FinalCTA.jsx
    └── Footer.jsx
```

## � Cómo iterar visualmente

Todo el diseño vive en **una sola fuente**: `src/index.css`, en el bloque `:root`.

Edita estas variables y todo cambia de inmediato (recarga la pestaña o usa HMR):

```css
:root {
  --color-accent: #6E5BFF;     /* color de marca principal */
  --grad-primary: linear-gradient(135deg, #6E5BFF 0%, #00D4FF 100%);
  --fs-display: clamp(2.4rem, 5vw, 4.2rem);  /* tamaño del titular del hero */
  --space-9: 6rem;              /* espaciado vertical de secciones */
  --radius-lg: 22px;            /* radio de tarjetas */
}
```

También puedes ajustar:
- **Espaciados**: cambia `--space-*` en `:root`.
- **Responsive**: cada grid tiene breakpoints `@media (max-width: 860px)` listos para ajustar.
- **Contenido**: cada componente es independiente. Edita textos directamente en su `.jsx`.

## � Principios aplicados

- **Sin librerías de UI**: CSS plano y custom properties para máxima flexibilidad.
- **HMR de Vite**: los cambios se ven al instante.
- **Tokens centralizados**: cambias un color en `:root` y se propaga.
- **Responsive real**: grids fluidas + `clamp()` para tipografía.
- **Accesibilidad básica**: FAQ con `<details>`, landmarks semánticos, contraste alto.

## 🛠 Scripts

- `npm run dev` — servidor de desarrollo
- `npm run build` — build de producción en `dist/`
- `npm run preview` — previsualizar el build
