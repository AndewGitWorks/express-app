import { useEffect, useState, type FormEvent } from "react";
import { createCustomer, deleteCustomer, getCustomers, updateCustomer } from "../api";
import type { Customer } from "../types";

type CustomerForm = {
  fullName: string;
  email: string;
  phone: string;
};

const emptyForm: CustomerForm = {
  fullName: "",
  email: "",
  phone: ""
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("ru-RU");
}

function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState<CustomerForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadCustomers() {
    try {
      setLoading(true);
      setError("");
      const data = await getCustomers();
      setCustomers(data);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось загрузить клиентов";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCustomers();
  }, []);

  function clearForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(customer: Customer) {
    setEditingId(customer.id);
    setForm({
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone ?? ""
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone.trim() ? form.phone : null
      };

      if (editingId) {
        await updateCustomer(editingId, payload);
      } else {
        await createCustomer(payload);
      }

      clearForm();
      await loadCustomers();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось сохранить клиента";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(customerId: number) {
    const confirmed = window.confirm("Удалить клиента?");
    if (!confirmed) {
      return;
    }

    try {
      setError("");
      await deleteCustomer(customerId);
      await loadCustomers();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Не удалось удалить клиента";
      setError(message);
    }
  }

  return (
    <section className="page-grid">
      <article className="card form-card">
        <h2>{editingId ? "Редактирование клиента" : "Новый клиент"}</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>
            ФИО
            <input
              value={form.fullName}
              onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))}
              required
              maxLength={255}
            />
          </label>

          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              required
              maxLength={255}
            />
          </label>

          <label>
            Телефон
            <input
              value={form.phone}
              onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
              maxLength={40}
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
          <h2>Клиенты</h2>
          <button className="ghost" type="button" onClick={() => void loadCustomers()}>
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
                  <th>ФИО</th>
                  <th>Email</th>
                  <th>Телефон</th>
                  <th>Создан</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.id}</td>
                    <td>{customer.fullName}</td>
                    <td>{customer.email}</td>
                    <td>{customer.phone ?? "-"}</td>
                    <td>{formatDate(customer.createdAt)}</td>
                    <td className="table-actions">
                      <button type="button" onClick={() => handleEdit(customer)}>
                        Изменить
                      </button>
                      <button type="button" className="danger" onClick={() => void handleDelete(customer.id)}>
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}

                {customers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted center">
                      Клиентов пока нет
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

export default CustomersPage;
