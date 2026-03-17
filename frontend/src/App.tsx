import { useMemo, useState } from "react";
import CustomersPage from "./pages/CustomersPage";
import OrdersPage from "./pages/OrdersPage";
import ProductsPage from "./pages/ProductsPage";

type Section = "products" | "customers" | "orders";

const sections: Array<{ id: Section; label: string; subtitle: string }> = [
  { id: "products", label: "Товары", subtitle: "Справочник и остатки" },
  { id: "customers", label: "Клиенты", subtitle: "Контакты покупателей" },
  { id: "orders", label: "Заказы", subtitle: "Оформление и статусы" }
];

function App() {
  const [activeSection, setActiveSection] = useState<Section>("products");

  const CurrentPage = useMemo(() => {
    if (activeSection === "products") {
      return ProductsPage;
    }

    if (activeSection === "customers") {
      return CustomersPage;
    }

    return OrdersPage;
  }, [activeSection]);

  return (
    <div className="app-shell">

      <nav className="tabs" aria-label="Разделы системы">
        {sections.map((section) => (
          <button
            key={section.id}
            className={`tab ${activeSection === section.id ? "active" : ""}`}
            onClick={() => setActiveSection(section.id)}
            type="button"
          >
            <span>{section.label}</span>
            <small>{section.subtitle}</small>
          </button>
        ))}
      </nav>

      <main>
        <CurrentPage />
      </main>
    </div>
  );
}

export default App;
