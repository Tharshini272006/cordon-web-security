import type { ComponentType } from "react"
import { Navigate, type RouteObject } from "react-router-dom"

/**
 * Every page is code-split. With the data router, a route's code is loaded
 * *before* the navigation commits: the current page stays on screen and the
 * root layout shows a progress bar until the next page is ready.
 */
function page(load: () => Promise<{ default: ComponentType }>) {
  return async () => ({ Component: (await load()).default })
}

export const routes: RouteObject[] = [
  // Public CORDON site
  { path: "/", lazy: page(() => import("@/app/cordon/home-page")) },
  { path: "/features", lazy: page(() => import("@/app/cordon/features-page")) },
  { path: "/architecture", lazy: page(() => import("@/app/cordon/architecture-page")) },
  { path: "/login", lazy: page(() => import("@/app/cordon/login-page")) },
  { path: "/signup", lazy: page(() => import("@/app/cordon/signup-page")) },
  { path: "/forgot-password", lazy: page(() => import("@/app/cordon/forgot-password-page")) },
  { path: "/reset-password", lazy: page(() => import("@/app/cordon/reset-password-page")) },
  { path: "/auth/callback", lazy: page(() => import("@/app/cordon/auth-callback-page")) },
  { path: "/demo/hotel-gate", lazy: page(() => import("@/app/cordon/hotel-gate-demo-page")) },
  {
    path: "/app",
    lazy: page(() => import("@/app/cordon/protected-app")),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "discover", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "network", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "threats", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "approvals", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "logs", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "lab", lazy: page(() => import("@/app/cordon/protected-area-page")) },
      { path: "settings", lazy: page(() => import("@/app/cordon/protected-area-page")) },
    ],
  },
  // Legacy template URLs must not expose sample pages as CORDON product routes.
  { path: "/landing", element: <Navigate to="/" replace /> },
  { path: "/dashboard", element: <Navigate to="/app/dashboard" replace /> },
  { path: "/auth/sign-in", element: <Navigate to="/login" replace /> },
  { path: "/auth/sign-in-2", element: <Navigate to="/login" replace /> },
  { path: "/auth/sign-in-3", element: <Navigate to="/login" replace /> },
  { path: "/auth/sign-up", element: <Navigate to="/signup" replace /> },
  { path: "/auth/sign-up-2", element: <Navigate to="/signup" replace /> },
  { path: "/auth/sign-up-3", element: <Navigate to="/signup" replace /> },
  { path: "/auth/forgot-password", element: <Navigate to="/forgot-password" replace /> },
  { path: "/auth/forgot-password-2", element: <Navigate to="/forgot-password" replace /> },
  { path: "/auth/forgot-password-3", element: <Navigate to="/forgot-password" replace /> },
  { path: "/settings/user", element: <Navigate to="/app/settings" replace /> },
  { path: "/settings/account", element: <Navigate to="/app/settings" replace /> },
  // CORDON-branded 404 for all other paths.
  { path: "*", lazy: page(() => import("@/app/cordon/not-found-page")) },
]
