import { useEffect, useState, type FormEvent } from "react";
import { createProduct, deleteProduct, getProducts, updateProduct } from "../api";
import type { Product } from "../types";

type ProductForm = {
  name: string;
  price: number;
  stock: number;
};

const emptyForm: ProductForm = {
  name: "",
  price: 0,
  stock: 0
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("ru-RU");
}

function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");
      const data = await getProducts();
      setProducts(data);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось загрузить товары";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  function clearForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      price: product.price,
      stock: product.stock
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await updateProduct(editingId, form);
      } else {
        await createProduct(form);
      }

      clearForm();
      await loadProducts();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось сохранить товар";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(productId: number) {
    const confirmed = window.confirm("Удалить товар?");
    if (!confirmed) {
      return;
    }

    try {
      setError("");
      await deleteProduct(productId);
      await loadProducts();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось удалить товар";
      setError(message);
    }
  }

  return (
    <section className="page-grid">
      <article className="card form-card">
        <h2>{editingId ? "Редактирование товара" : "Новый товар"}</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>
            Название
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              required
              maxLength={200}
            />
          </label>

          <label>
            Цена
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(event) => setForm((prev) => ({ ...prev, price: Number(event.target.value) }))}
              required
            />
          </label>

          <label>
            Остаток
            <input
              type="number"
              min={0}
              step="1"
              value={form.stock}
              onChange={(event) => setForm((prev) => ({ ...prev, stock: Number(event.target.value) }))}
              required
            />
          </label>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? "Сохраняю..." : editingId ? "Обновить" : "Создать"}
            </button>

            {editingId && (
              <button type="button" className="ghost" onClick={clearForm}>
                Отмена
              </button>
            )}
          </div>
        </form>
      </article>

      <article className="card table-card">
        <div className="card-title-row">
          <h2>Товары</h2>
          <button className="ghost" type="button" onClick={() => void loadProducts()}>
            Обновить
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}

        {loading ? (
          <p className="muted">Загрузка...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Название</th>
                  <th>Цена</th>
                  <th>Остаток</th>
                  <th>Создан</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.id}</td>
                    <td>{product.name}</td>
                    <td>{product.price.toFixed(2)} ₽</td>
                    <td>{product.stock}</td>
                    <td>{formatDate(product.createdAt)}</td>
                    <td className="table-actions">
                      <button type="button" onClick={() => handleEdit(product)}>
                        Изменить
                      </button>
                      <button type="button" className="danger" onClick={() => void handleDelete(product.id)}>
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}

                {products.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted center">
                      Товаров пока нет
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}

export default ProductsPage;
