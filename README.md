# Restaurante La Trujilla — Pedidos en Sabaneta

Aplicación web para la gestión de pedidos del **Restaurante La Trujilla** en Sabaneta, construida con React y Vite.

## Tecnologías utilizadas

- **React 19** (`react`, `react-dom`)
- **Vite 6** (`vite`, `@vitejs/plugin-react`)
- **Lucide React** (`lucide-react`) para iconografía

## Requisitos previos

- [Node.js](https://nodejs.org/) (versión 18 o superior recomendada)
- `npm` (incluido con Node.js)

## Instalación y uso local

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

3. Abre la URL que aparece en la terminal (por defecto `http://localhost:5173`).

## Scripts disponibles

- `npm run dev`: Inicia el entorno de desarrollo con recarga en caliente.
- `npm run build`: Genera la versión optimizada para producción en la carpeta `dist/`.
- `npm run preview`: Previsualiza localmente el build de producción.

## Estructura del proyecto

```text
├── public/           # Archivos estáticos (imágenes, logo, etc.)
├── src/
│   ├── components/   # Componentes reutilizables de la interfaz
│   ├── data/         # Datos del menú y configuración
│   ├── utils/        # Funciones auxiliares
│   ├── App.jsx       # Componente principal
│   ├── main.jsx      # Punto de entrada de React
│   └── styles.css    # Estilos globales
├── index.html        # Plantilla HTML principal
├── package.json      # Dependencias y scripts
└── vite.config.js    # Configuración de Vite
```

## Despliegue

Para desplegar en plataformas como **Vercel**, **Netlify** o **Cloudflare Pages**:

- **Comando de compilación (Build command):** `npm run build`
- **Directorio de salida (Output directory):** `dist`
