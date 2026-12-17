import { startNewYearTheme } from "../../src/lib/newYearTheme";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

startNewYearTheme();

createRoot(document.getElementById("root")!).render(<App />);
