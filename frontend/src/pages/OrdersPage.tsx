import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createOrder, deleteOrder, getCustomers, getOrders, getProducts, updateOrder } from "../api";
import { orderStatuses, type Customer, type Order, type OrderStatus, type Product } from "../types";

type OrderFormItem = {
  productId: number;
  quantity: number;
};

type OrderForm = {
  customerId: number;
  status: OrderStatus;
  items: OrderFormItem[];
};

const emptyForm: OrderForm = {
  customerId: 0,
  status: "NEW",
  items: [{ productId: 0, quantity: 1 }]
};

const statusLabels: Record<OrderStatus, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтвержден",
  PAID: "Оплачен",
  SHIPPED: "Отгружен",
  COMPLETED: "Завершен",
  CANCELLED: "Отменен"
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("ru-RU");
}

function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<OrderForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [ordersData, customersData, productsData] = await Promise.all([
        getOrders(),
        getCustomers(),
        getProducts()
      ]);

      setOrders(ordersData);
      setCustomers(customersData);
      setProducts(productsData);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось загрузить заказы";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  function clearForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(order: Order) {
    setEditingId(order.id);
    setForm({
      customerId: order.customerId,
      status: order.status,
      items: order.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity
      }))
    });
  }

  function addItemRow() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { productId: 0, quantity: 1 }]
    }));
  }

  function removeItemRow(index: number) {
    setForm((prev) => {
      const nextItems = prev.items.filter((_, currentIndex) => currentIndex !== index);
      return {
        ...prev,
        items: nextItems.length > 0 ? nextItems : [{ productId: 0, quantity: 1 }]
      };
    });
  }

  function updateItem(index: number, patch: Partial<OrderFormItem>) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, currentIndex) =>
        currentIndex === index
          ? {
            ...item,
            ...patch
          }
          : item
      )
    }));
  }

  const totalPreview = useMemo(() => {
    return form.items.reduce((sum, item) => {
      const product = products.find((entry) => entry.id === item.productId);
      if (!product) {
        return sum;
      }

      return sum + product.price * item.quantity;
    }, 0);
  }, [form.items, products]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        customerId: form.customerId,
        status: form.status,
        items: form.items
      };

      if (editingId) {
        await updateOrder(editingId, payload);
      } else {
        await createOrder(payload);
      }

      clearForm();
      await loadData();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось сохранить заказ";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(orderId: number) {
    const confirmed = window.confirm("Удалить заказ? Остатки по товарам будут возвращены на склад.");
    if (!confirmed) {
      return;
    }

    try {
      setError("");
      await deleteOrder(orderId);
      await loadData();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось удалить заказ";
      setError(message);
    }
  }

  return (
    <section className="page-grid orders-layout">
      <article className="card form-card">
        <h2>{editingId ? "Редактирование заказа" : "Новый заказ"}</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <label className="max-w-100%">
            Клиент
            <select
              value={form.customerId}
              onChange={(event) => setForm((prev) => ({ ...prev, customerId: Number(event.target.value) }))}
              required
            >
              <option value={0}>Выберите клиента</option>
              {customers.map((customer) => {
                const displayText = `${customer.fullName} (${customer.email})` ? customer.fullName.length > 40
                  ? customer.fullName.substring(0, 40) + '...'
                  : customer.fullName
                  : customer.email;
                  
                return (
                  <option key={customer.id} value={customer.id}>
                  {displayText}{/*  ({customer.email}) */}
                </option>
                );
              }
              )}
            </select>
          </label>

          <label>
            Статус
            <select
              value={form.status}
              onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as OrderStatus }))}
            >
              {orderStatuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </label>

          <div className="items-editor">
            <div className="card-title-row compact">
              <h3>Позиции заказа</h3>
              <button type="button" className="ghost" onClick={addItemRow}>
                Добавить позицию
              </button>
            </div>

            {form.items.map((item, index) => (
              <div className="item-row" key={index}>
                <select
                  value={item.productId}
                  onChange={(event) => updateItem(index, { productId: Number(event.target.value) })}
                  required
                  title={products.find(p => p.id === item.productId)?.name} // Подсказка при наведении
                >
                  <option value={0}>Выберите товар</option>
                  {products.map((product) => {
                    const displayText = product.name.length > 40
                      ? product.name.substring(0, 40) + '...'
                      : product.name;

                    return (
                      <option key={product.id} value={product.id} title={product.name}>
                        {displayText} (ост: {product.stock}, {product.price.toFixed(2)} ₽)
                      </option>
                    );
                  })}
                </select>

                <input
                  type="number"
                  min={1}
                  step={1}
                  value={item.quantity}
                  onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })}
                  required
                />

                <button type="button" className="danger" onClick={() => removeItemRow(index)}>
                  Убрать
                </button>
              </div>
            ))}

            <p className="total-preview">Предварительная сумма: {totalPreview.toFixed(2)} ₽</p>
          </div>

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
          <h2>Заказы</h2>
          <button className="ghost" type="button" onClick={() => void loadData()}>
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
                  <th>Клиент</th>
                  <th>Статус</th>
                  <th>Сумма</th>
                  <th>Позиции</th>
                  <th>Создан</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.customer.fullName}</td>
                    <td>
                      <span className={`status status-${order.status.toLowerCase()}`}>{statusLabels[order.status]}</span>
                    </td>
                    <td>{order.total.toFixed(2)} ₽</td>
                    <td>
                      {order.items.map((item) => `${item.product.name} x${item.quantity}`).join(", ") || "-"}
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td className="table-actions">
                      <button type="button" onClick={() => handleEdit(order)}>
                        Изменить
                      </button>
                      <button type="button" className="danger" onClick={() => void handleDelete(order.id)}>
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}

                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="muted center">
                      Заказов пока нет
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

export default OrdersPage;
