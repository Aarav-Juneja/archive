import { StrictMode } from "react";
import { createBrowserRouter, redirect, RouterProvider } from "react-router-dom";
import Index from "./pages/App";
import Login from "./pages/login";
import Home from "./pages/home";
import Register from "./pages/register";
import Tests from "./pages/tests";
import Create from "./pages/tests/create";
import View from "./pages/tests/view";
import runs from "./pages/runs";

const router = createBrowserRouter([
    { path: "/", element: <Index /> },
    { path: "/login", element: <Login />, action: Login.action },
    { path: "/register", element: <Register />, action: Register.action },
    { path: "/home", element: <Home />, loader: Home.loader },
    { path: "/tests", element: <Tests /> },
    { path: "/tests/create", element: <Create />, action: Create.action },
    { path: "/tests/view/:id", element: <View />, loader: View.loader },
    ...runs,
    {
        path: "/logout",
        action: async () => {
            await fetch("/api/logout", {
                method: "POST",
            });
            return redirect("/");
        },
    },
]);

export default function App() {
    return (
        <StrictMode>
            <RouterProvider router={router} />
        </StrictMode>
    );
}
