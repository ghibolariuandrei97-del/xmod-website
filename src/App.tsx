import { useEffect } from "react";
import { RouterProvider, useRoute } from "./router";
import { Nav, Footer } from "./components/Layout";
import { findRoute } from "./routes";

function Page() {
  const { path } = useRoute();
  const route = findRoute(path);
  useEffect(() => {
    document.title = route.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", route.description);
  }, [route]);
  const C = route.Component;
  return <main id="main" key={route.path}><C /></main>;
}

export default function App({ path }: { path: string }) {
  return (
    <RouterProvider initial={path}>
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <Page />
      <Footer />
    </RouterProvider>
  );
}
