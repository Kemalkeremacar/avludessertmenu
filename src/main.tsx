import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LanguageProvider } from "./i18n/LanguageContext";
import "./index.css";

const MenuPage = lazy(() => import("./menu/MenuPage"));
const AdminRoutes = lazy(() => import("./AdminRoutes"));

// Avlu fotoğrafı menü kodu inerken yüklenmeye başlasın
if (window.location.pathname === "/") new Image().src = "/courtyard.webp";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<MenuPage />} />
            <Route path="/admin/*" element={<AdminRoutes />} />
          </Routes>
        </Suspense>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);
