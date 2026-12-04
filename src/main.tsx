import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { routeOf } from "./router";
import "./styles.css";

// GitHub Pages serves 404.html for unknown paths; it carries the requested path so the app can show the right page.
const path = routeOf(location.pathname);
const root = document.getElementById("root")!;
const app = <App path={path} />;
if (root.dataset.route === path && root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
