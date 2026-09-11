# 🚀 Snap Frontend

Snap is a modern, high-performance URL shortener frontend built with React, TypeScript, and Tailwind CSS.

## 🛠️ Tech Stack

- **Framework**: [React 18](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Routing**: [React Router 6](https://reactrouter.com/)
- **HTTP Client**: [Axios](https://axios-http.com/)
- **Visualization**: [Recharts](https://recharts.org/)
- **Icons**: [Lucide React](https://lucide.dev/)

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm (installed with Node.js)

### Installation & Setup

1. **Navigate to the client directory**:
   ```bash
   cd client
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   The app will typically be available at `http://localhost:5173`.

## 🗺️ App Layout & Architecture

### Pages
- **Landing Page (`/`)**: High-conversion home page explaining the service.
- **Login Page (`/login`)**: User authentication entry.
- **Register Page (`/register`)**: Account creation.
- **Dashboard (`/dashboard`)**: (Protected) The central hub for managing links and viewing analytics.

### Key Components
- **AuthContext**: Manages the global authentication state (JWT token, user profile) and persists session data in `localStorage`.
- **PrivateRoute**: A wrapper component that ensures only authenticated users can access protected routes.
- **API Client**: A configured Axios instance with interceptors to automatically attach the Bearer token to requests.

## 📜 Available Scripts

- `npm run dev`: Starts the Vite development server.
- `npm run build`: Compiles the TypeScript code and builds the production bundle.
- `npm run preview`: Locally previews the production build.
