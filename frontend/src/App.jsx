
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Package, Warehouse, ShoppingCart,
  ClipboardList, Truck, RotateCcw, CreditCard,
  ChartNoAxesCombined, Search, Bell, RefreshCw,
  Menu, Boxes, Users, ArrowUpRight,
  Plus, Pencil, Trash2, X, Save, LogOut
} from "lucide-react";

import Login from "./Login";
import "./App.css";
import CustomerDashboard from "./CustomerDashboard";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

const API = "http://localhost:5000/api";

const sections = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Products", icon: Package, endpoint: "products" },
  { name: "Inventory", icon: Warehouse, endpoint: "inventory" },
  { name: "Orders", icon: ShoppingCart, endpoint: "orders" },
  { name: "Purchase Orders", icon: ClipboardList, endpoint: "purchase-orders" },
  { name: "Suppliers", icon: Users, endpoint: "suppliers" },
  { name: "Shipments", icon: Truck, endpoint: "shipments" },
  { name: "Returns", icon: RotateCcw, endpoint: "returns" },
  { name: "Payments", icon: CreditCard, endpoint: "payments" },
  { name: "Stock Movements", icon: Boxes, endpoint: "stock-movements" },
  { name: "Reports", icon: ChartNoAxesCombined }
];

function getSavedAuth() {
  try {
    const saved = sessionStorage.getItem("stockflowAuth");
    return saved ? JSON.parse(saved) : null;
  } catch {
    sessionStorage.removeItem("stockflowAuth");
    return null;
  }
}

function App() {
  const [auth, setAuth] = useState(getSavedAuth);

  const [active, setActive] = useState("Dashboard");
  const [data, setData] = useState([]);
  const [all, setAll] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [savingOrderId, setSavingOrderId] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState("");
const [analytics, setAnalytics] = useState(null);
const monthlySalesData = (analytics?.monthlySales || []).map((item) => ({
  month: `${item._id.month}/${item._id.year}`,
  sales: Number(item.sales || 0)
}));
  const [productForm, setProductForm] = useState({
    name: "",
    SKU: "",
    categoryId: "",
    price: "",
    description: ""
  });

  const [productMessage, setProductMessage] = useState("");
  const [productError, setProductError] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  // LOGIN
  const handleLogin = (loginData) => {
    const user = loginData.user || loginData.safeUser;

    if (!loginData.token || !user) {
      alert("Login response is incomplete. Check backend login response.");
      return;
    }

    const authData = {
      token: loginData.token,
      user
    };

    sessionStorage.setItem("stockflowAuth", JSON.stringify(authData));
    setAuth(authData);
    setActive("Dashboard");
  };

  // LOGOUT
  const handleLogout = () => {
    sessionStorage.removeItem("stockflowAuth");
    setAuth(null);
    setData([]);
    setAll({});
    setActive("Dashboard");
    setSearch("");
  };

  // API REQUEST WITH JWT
  const apiFetch = (url, options = {}) => {
    return fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${auth.token}`
      }
    });
  };

  // LOAD DASHBOARD DATA

// LOAD DASHBOARD ANALYTICS
const loadDashboard = async () => {
  setLoading(true);
  setError("");

  try {
    const response = await apiFetch(`${API}/analytics`);

    if (!response.ok) {
      throw new Error("Analytics could not load.");
    }

    const result = await response.json();

    if (!result.success || !result.analytics) {
      throw new Error("Invalid analytics response.");
    }

    setAnalytics(result.analytics);
  } catch (err) {
    setError(err.message || "Dashboard data load nahi ho saka.");
  } finally {
    setLoading(false);
  }
};


  // LOAD SELECTED SECTION
  const loadData = async (section) => {
    const selected = sections.find(s => s.name === section);

    if (!selected?.endpoint) {
      setData([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await apiFetch(`${API}/${selected.endpoint}`);

      if (!response.ok) {
        throw new Error("Could not load data");
      }

      const result = await response.json();
      const records = Array.isArray(result) ? result : [];

      setData(records);

      setAll(prev => ({
        ...prev,
        [section]: records
      }));
    } catch (err) {
      setError("Backend se connection nahi ho raha. Server check karo.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!auth?.token) return;

    if (active === "Dashboard") {
      loadDashboard();
    } else {
      loadData(active);
    }
  }, [active, auth?.token]);

  // NAVIGATION
  const choosePage = (name) => {
    setActive(name);
    setSearch(false);
    setSearch("");
    setMenu(false);
    setProductMessage("");
    setProductError("");
    setOrderMessage("");
    setOrderError("");
  };

  // REFRESH
  const refreshPage = () => {
    if (active === "Dashboard") {
      loadDashboard();
    } else {
      loadData(active);
    }
  };

  // ADD PRODUCT
  const openAddProduct = () => {
    setEditingProduct(null);

    setProductForm({
      name: "",
      SKU: "",
      categoryId: "",
      price: "",
      description: ""
    });

    setProductMessage("");
    setProductError("");
    setShowProductForm(true);
  };

  // EDIT PRODUCT
  const openEditProduct = (product) => {
    setEditingProduct(product);

    setProductForm({
      name: product.name || "",
      SKU: product.SKU || "",
      categoryId: product.categoryId || "",
      price: product.price ?? "",
      description: product.description || ""
    });

    setProductMessage("");
    setProductError("");
    setShowProductForm(true);
  };

  // SAVE PRODUCT
  const saveProduct = async (e) => {
    e.preventDefault();

    setSavingProduct(true);
    setProductError("");
    setProductMessage("");

    const payload = {
      name: productForm.name.trim(),
      categoryId: productForm.categoryId.trim(),
      price: Number(productForm.price),
      description: productForm.description.trim()
    };

    if (
      !payload.name ||
      !payload.categoryId ||
      !Number.isFinite(payload.price) ||
      payload.price <= 0
    ) {
      setProductError("Please enter valid product details.");
      setSavingProduct(false);
      return;
    }

    if (!editingProduct && !productForm.SKU.trim()) {
      setProductError("Product SKU is required.");
      setSavingProduct(false);
      return;
    }

    try {
      const url = editingProduct
        ? `${API}/products/${encodeURIComponent(editingProduct.SKU)}`
        : `${API}/products`;

      const response = await apiFetch(url, {
        method: editingProduct ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(
          editingProduct
            ? payload
            : { ...payload, SKU: productForm.SKU.trim() }
        )
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Product could not be saved.");
      }

      setProductMessage(result.message || "Product saved successfully.");
      setShowProductForm(false);

      await loadData("Products");
    } catch (err) {
      setProductError(err.message);
    } finally {
      setSavingProduct(false);
    }
  };

  // DELETE PRODUCT
  const deleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Delete product ${product.name} (${product.SKU})?`
    );

    if (!confirmed) return;

    setProductError("");
    setProductMessage("");

    try {
      const response = await apiFetch(
        `${API}/products/${encodeURIComponent(product.SKU)}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Product could not be deleted.");
      }

      setProductMessage(result.message || "Product deleted successfully.");

      await loadData("Products");
    } catch (err) {
      setProductError(err.message);
    }
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = async (order, newStatus) => {
    if (!newStatus || newStatus === order.status) return;

    setSavingOrderId(order.orderId);
    setOrderMessage("");
    setOrderError("");

    try {
      const response = await apiFetch(
        `${API}/orders/${encodeURIComponent(order.orderId)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            status: newStatus
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || result.error || "Order status update failed."
        );
      }

      setOrderMessage(
        `Order ${order.orderId} status updated to ${newStatus}.`
      );

      await loadData("Orders");
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSavingOrderId("");
    }
  };

  // SEARCH FILTER
  const filtered = data.filter(item =>
    JSON.stringify(item).toLowerCase().includes(search.toLowerCase())
  );

const totalProducts = analytics?.totalProducts ?? 0;
const totalOrders = analytics?.totalOrders ?? 0;
const totalRevenue = analytics?.totalRevenue ?? 0;
const lowStockCount = analytics?.lowStockCount ?? 0;

  const title = active === "Dashboard" ? "Overview" : active;

  const userName = auth?.user?.name || "User";
  const userRole = String(auth?.user?.role || "").toLowerCase();

  if (!auth?.token) {
    return <Login onLogin={handleLogin} />;
  }

  if (userRole === "customer") {
    return (
      <CustomerDashboard
        user={auth.user}
        onLogout={handleLogout}
      />
    );
  }

  if (userRole !== "admin") {
    return <h2>Access denied: Unknown account role.</h2>;
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "show" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Boxes size={25} />
          </div>

          <div>
            <h2>StockFlow</h2>
            <span>INVENTORY SYSTEM</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {sections.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${active === item.name ? "active" : ""}`}
                onClick={() => choosePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
                {active === item.name && <span className="active-dot" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot" />
            <div>
              <strong>System Online</strong>
              <small>MongoDB connected via API</small>
            </div>
          </div>

          <div className="user-profile">
            <div className="avatar">SF</div>
            <div>
              <strong>{userName}</strong>
              <small>{userRole}</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{title}</strong>
          </div>

          <div className="top-actions">
            <span className="today-label">Inventory Management</span>

            <button className="icon-button" title="Notifications">
              <Bell size={19} />
            </button>

            <div className="top-avatar">SF</div>

            <button
              className="logout-button"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">STOCKFLOW / MANAGEMENT</div>

              <h1>{title}</h1>

              <p>
                {active === "Dashboard"
                  ? "Monitor your business operations and inventory."
                  : `Manage and monitor your ${active.toLowerCase()} records.`}
              </p>
            </div>

            <button className="refresh-button" onClick={refreshPage}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {active === "Dashboard" ? (
            <>
              <div className="welcome-panel">
                <div>
                  <span className="welcome-tag">BUSINESS OVERVIEW</span>

                  <h2>
                    Manage your stock.<br />
                    Move your business forward.
                  </h2>

                  <p>
                    One place to manage products, warehouses and orders.
                  </p>
                </div>

                <div className="welcome-art">
                  <Boxes size={100} />
                </div>
              </div>

              {error && <div className="error-box">{error}</div>}

              <div className="section-title">
                <h3>Business Summary</h3>
                <span>Live database records</span>
              </div>

              <div className="stats-grid">
                {[
                  {
                    label: "Total Products",
                    value: totalProducts,
                    icon: Package,
                    color: "blue",
                    page: "Products"
                  },
                  {
                    label: "Total Orders",
                    value: totalOrders,
                    icon: ShoppingCart,
                    color: "purple",
                    page: "Orders"
                  },
{
  label: "Total Revenue",
  value: `Rs. ${totalRevenue.toLocaleString("en-PK")}`,
  icon: CreditCard,
  color: "green",
  page: "Payments"
},
{
  label: "Low Stock Items",
  value: lowStockCount,
  icon: Warehouse,
  color: "orange",
  page: "Inventory"
}
                ].map(card => {
                  const Icon = card.icon;

                  return (
                    <button
                      className="stat-card"
                      key={card.label}
                      onClick={() => choosePage(card.page)}
                    >
                      <div className={`stat-icon ${card.color}`}>
                        <Icon size={21} />
                      </div>

                      <span>{card.label}</span>

                      <strong>{loading ? "..." : card.value}</strong>

                      <small>
                        View details <ArrowUpRight size={13} />
                      </small>
                    </button>
                  );
                })}
              </div>

              <div className="section-title">
                <h3>Quick Access</h3>
                <span>Frequently used modules</span>
              </div>

              <div className="quick-grid">
                {["Products", "Inventory", "Orders", "Returns"].map(name => (
                  <button
                    key={name}
                    className="quick-card"
                    onClick={() => choosePage(name)}
                  >
                    <span>{name}</span>
                    <ArrowUpRight size={17} />
                  </button>
                ))}
              </div>

              <div className="section-title">y
                <div className="table-card sales-chart-card">
  <div className="section-header">
    <h3>Monthly Sales Overview</h3>
    <span>Sales Performance</span>
  </div>

  {monthlySalesData.length > 0 ? (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={monthlySalesData}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip
          formatter={(value) =>
            `Rs. ${Number(value).toLocaleString()}`
          }
        />
        <Bar
          dataKey="sales"
          fill="#2563eb"
          radius={[6, 6, 0, 0]}
          name="Sales"
        />
      </BarChart>
    </ResponsiveContainer>
  ) : (
    <div className="empty-state">
      No monthly sales data available.
    </div>
  )}
</div>
                <h3>Recent Orders</h3>

                <button
                  className="text-button"
                  onClick={() => choosePage("Orders")}
                >
                  View all orders →
                </button>
              </div>

              <div className="table-card">
  {loading ? (
    <div className="empty-state">
      Loading dashboard...
    </div>
  ) : analytics?.recentOrders?.length ? (
    <DataTable rows={analytics.recentOrders} />
  ) : (
    <div className="empty-state">
      No recent orders available.
    </div>
  )}
</div>
            </>
          ) : active === "Reports" ? (
            <div className="report-panel">
              <div className="report-intro">
                <ChartNoAxesCombined size={30} />
                <h2>Business Reports</h2>
                <p>
                  Explore database records and operational summaries.
                </p>
              </div>

              <div className="report-grid">
                {["Orders", "Payments", "Inventory", "Stock Movements"].map(name => (
                  <button
                    key={name}
                    onClick={() => choosePage(name)}
                  >
                    {name} Records <ArrowUpRight />
                  </button>
                ))}
              </div>

              <p className="report-note">
                Detailed aggregation reports are available in the MongoDB database scripts.
              </p>
            </div>
          ) : (
            <>
              {active === "Products" && (
                <div className="section-title product-heading">
                  <div>
                    <h3>Product Management</h3>
                    <span>Add, edit and manage your products.</span>
                  </div>

                  <button
                    className="refresh-button"
                    onClick={openAddProduct}
                  >
                    <Plus size={17} /> Add Product
                  </button>
                </div>
              )}

              <div className="toolbar">
                <div className="search-box">
                  <Search size={18} />

                  <input
                    placeholder={`Search ${active.toLowerCase()}...`}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <div className="toolbar-right">
                  <span className="record-count">
                    {filtered.length} records
                  </span>
                </div>
              </div>

              {error && <div className="error-box">{error}</div>}

              {productMessage && active === "Products" && (
                <div className="success-box">{productMessage}</div>
              )}

              {productError && active === "Products" && !showProductForm && (
                <div className="error-box">{productError}</div>
              )}

              {active === "Orders" && orderMessage && (
                <div className="success-box">{orderMessage}</div>
              )}

              {active === "Orders" && orderError && (
                <div className="error-box">{orderError}</div>
              )}

              <div className="table-card">
                {loading ? (
                  <div className="empty-state">Loading records...</div>
                ) : filtered.length ? (
                  active === "Products" ? (
                    <ProductTable
                      rows={filtered}
                      onEdit={openEditProduct}
                      onDelete={deleteProduct}
                    />
                  ) : active === "Orders" ? (
                    <OrdersTable
                      rows={filtered}
                      onUpdateStatus={updateOrderStatus}
                      savingOrderId={savingOrderId}
                    />
                  ) : (
                    <DataTable rows={filtered} />
                  )
                ) : (
                  <div className="empty-state">
                    <Package size={34} />
                    <strong>No records found</strong>
                    <span>
                      {error || "There are no records to display."}
                    </span>
                  </div>
                )}
              </div>

              <p className="table-footnote">
                Data retrieved from your existing StockFlow backend API.
              </p>
            </>
          )}
        </div>

        {showProductForm && (
          <div className="modal-overlay">
            <div className="product-modal">
              <div className="modal-header">
                <div>
                  <h2>
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h2>
                  <p>Enter your product information below.</p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={saveProduct}>
                <label>Product Name</label>

                <input
                  value={productForm.name}
                  onChange={e =>
                    setProductForm({
                      ...productForm,
                      name: e.target.value
                    })
                  }
                  placeholder="Enter product name"
                  required
                />

                <label>Product SKU</label>

                <input
                  value={productForm.SKU}
                  onChange={e =>
                    setProductForm({
                      ...productForm,
                      SKU: e.target.value
                    })
                  }
                  placeholder="e.g. WM-104"
                  disabled={!!editingProduct}
                  required
                />

                <label>Category ID</label>

                <input
                  value={productForm.categoryId}
                  onChange={e =>
                    setProductForm({
                      ...productForm,
                      categoryId: e.target.value
                    })
                  }
                  placeholder="e.g. CAT-01"
                  required
                />

                <label>Price (Rs.)</label>

                <input
                  type="number"
                  min="1"
                  value={productForm.price}
                  onChange={e =>
                    setProductForm({
                      ...productForm,
                      price: e.target.value
                    })
                  }
                  placeholder="Enter price"
                  required
                />

                <label>Description</label>

                <textarea
                  value={productForm.description}
                  onChange={e =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value
                    })
                  }
                  placeholder="Product description"
                />

                {productError && (
                  <p className="form-error">{productError}</p>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                  >
                    Cancel
                  </button>

                  <button type="submit" disabled={savingProduct}>
                    <Save size={16} />
                    {savingProduct ? "Saving..." : "Save Product"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// GENERIC DATA TABLE
function DataTable({ rows }) {
  if (!rows.length) return null;

  const columns = Object.keys(rows[0]).filter(key => key !== "_id");

  const formatCurrency = value =>
    `Rs. ${Number(value).toLocaleString("en-PK")}`;

  const displayValue = (value, column) => {
    if (value === null || value === undefined) return "—";

    if (column === "items" && Array.isArray(value)) {
      return (
        <div className="po-items">
          {value.map((item, index) => (
            <div className="po-item" key={index}>
              <strong>{item.productSKU || item.productName || "Product"}</strong>
              <span>Qty: {item.quantity ?? "—"}</span>
              <span>
                Unit Cost: {formatCurrency(item.unitCost ?? item.unitPrice ?? 0)}
              </span>
            </div>
          ))}
        </div>
      );
    }

    if (Array.isArray(value)) {
      return value.length ? value.join(", ") : "—";
    }

    if (typeof value === "object") {
      return value.name || value.productSKU || value._id || "Details";
    }

    if (
      ["totalAmount", "amount", "unitCost", "unitPrice", "price"].includes(column)
    ) {
      return formatCurrency(value);
    }

    if (
      ["orderDate", "receivedAt", "createdAt", "updatedAt"].includes(column)
    ) {
      const date = new Date(value);
      return Number.isNaN(date.getTime())
        ? String(value)
        : date.toLocaleString();
    }

    return String(value);
  };

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col}>
                {col.replace(/([A-Z])/g, " $1")}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr key={row._id || index}>
              {columns.map(col => (
                <td key={col}>
                  {col.toLowerCase().includes("status") ? (
                    <span className={`status-pill ${String(row[col]).toLowerCase()}`}>
                      {displayValue(row[col], col)}
                    </span>
                  ) : (
                    displayValue(row[col], col)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// PRODUCT TABLE
function ProductTable({ rows, onEdit, onDelete }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Category</th>
            <th>Price</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {rows.map(product => (
            <tr key={product.SKU}>
              <td>{product.name}</td>
              <td>{product.SKU}</td>
              <td>{product.categoryId}</td>
              <td>Rs. {Number(product.price).toLocaleString()}</td>
              <td>{product.isActive ? "Active" : "Inactive"}</td>

              <td>
                <button
                  type="button"
                  onClick={() => onEdit(product)}
                  title="Edit product"
                >
                  <Pencil size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(product)}
                  title="Delete product"
                >
                  <Trash2 size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ORDERS TABLE

function OrdersTable({ rows, onUpdateStatus, savingOrderId }) {
  const [selectedStatuses, setSelectedStatuses] = useState({});

  const statuses = [
    "pending",
    "confirmed",
    "shipped",
    "delivered",
    "cancelled"
  ];

  return (
    <div className="table-scroll">
      <table className="orders-table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Total Amount</th>
            <th>Current Status</th>
            <th>Update Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((order, index) => {
            const selectedStatus =
              selectedStatuses[order.orderId] || order.status || "pending";

            return (
              <tr key={order._id || order.orderId || index}>
                <td className="order-id-cell">{order.orderId}</td>
                <td>{order.customerEmail || "Customer"}</td>
                <td className="order-amount">
                  Rs. {Number(order.totalAmount || 0).toLocaleString("en-PK")}
                </td>
                <td>
                  <span className={`order-status-badge ${String(order.status || "pending").toLowerCase()}`}>
                    {order.status || "pending"}
                  </span>
                </td>
                <td>
                  <select
                    className="order-status-select"
                    value={selectedStatus}
                    onChange={e =>
                      setSelectedStatuses(previous => ({
                        ...previous,
                        [order.orderId]: e.target.value
                      }))
                    }
                    disabled={savingOrderId === order.orderId}
                  >
                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="order-update-btn"
                    disabled={
                      savingOrderId === order.orderId ||
                      selectedStatus === order.status
                    }
                    onClick={() => onUpdateStatus(order, selectedStatus)}
                  >
                    <Save size={15} />
                    {savingOrderId === order.orderId ? "Updating..." : "Update"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}


export default App;
