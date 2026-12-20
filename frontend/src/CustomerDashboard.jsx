
import { useEffect, useState, useCallback } from "react";
import {
  LogOut, Search, ShoppingBag, ShoppingCart, Plus, Minus,
  Trash2, X, Package, ClipboardList, RefreshCw, User,
  Clock, CheckCircle, Truck, AlertCircle, CreditCard,
  RotateCcw
} from "lucide-react";
import "./CustomerDashboard.css";

const API = "http://localhost:5000/api";

function CustomerDashboard({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [returns, setReturns] = useState([]);

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [error, setError] = useState("");
  const [ordersError, setOrdersError] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [activeTab, setActiveTab] = useState("products");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [returnSKU, setReturnSKU] = useState("");
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [returnMessage, setReturnMessage] = useState("");
  const [returnLoading, setReturnLoading] = useState(false);

  const getToken = () => {
    try {
      const savedAuth = JSON.parse(
        sessionStorage.getItem("stockflowAuth") || "{}"
      );
      return savedAuth.token;
    } catch {
      return null;
    }
  };

  const authHeaders = () => ({
    Authorization: `Bearer ${getToken()}`
  });

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/products`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Products load nahi ho sake.");
      }

      const list = Array.isArray(data) ? data : data.products || [];
      setProducts(list.filter(product => product.isActive !== false));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setOrdersLoading(true);
      setOrdersError("");

      const response = await fetch(`${API}/orders`, {
        headers: authHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Orders load nahi ho sake.");
      }

      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch (err) {
      setOrdersError(err.message);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const fetchPayments = useCallback(async () => {
    try {
      const response = await fetch(`${API}/payments`, {
        headers: authHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payments load nahi ho sakin.");
      }

      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Payments:", err.message);
    }
  }, []);

  const fetchReturns = useCallback(async () => {
    try {
      const response = await fetch(`${API}/returns`, {
        headers: authHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Returns load nahi ho sakin.");
      }

      setReturns(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Returns:", err.message);
    }
  }, []);

  const refreshCustomerData = useCallback(async () => {
    await Promise.all([
      fetchOrders(),
      fetchPayments(),
      fetchReturns()
    ]);
  }, [fetchOrders, fetchPayments, fetchReturns]);

  useEffect(() => {
    fetchProducts();
    refreshCustomerData();
  }, [fetchProducts, refreshCustomerData]);

  const addToCart = (product) => {
    setCart(previousCart => {
      const existing = previousCart.find(
        item => item._id === product._id
      );

      if (existing) {
        return previousCart.map(item =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });

    setCheckoutMessage("");
  };

  const updateQuantity = (id, change) => {
    setCart(previousCart =>
      previousCart
        .map(item =>
          item._id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart(previousCart =>
      previousCart.filter(item => item._id !== id)
    );
  };

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity, 0
  );

  const cartTotal = cart.reduce(
    (total, item) =>
      total + Number(item.price || 0) * item.quantity, 0
  );

  // CREATE ORDER AND PAYMENT RECORD
  const handleCheckout = async () => {
    if (!cart.length) return;

    try {
      setCheckoutLoading(true);
      setCheckoutMessage("");

      const token = getToken();

      if (!token) {
        throw new Error("Please login again.");
      }

      const orderResponse = await fetch(`${API}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          items: cart.map(item => ({
            productSKU: item.SKU || item.productSKU,
            quantity: item.quantity
          }))
        })
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.message || orderData.error || "Order creation failed."
        );
      }

      // Create a pending payment record for this order
      const paymentResponse = await fetch(`${API}/payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: orderData.orderId,
          paymentMethod
        })
      });

      const paymentData = await paymentResponse.json();

      if (!paymentResponse.ok) {
        setCheckoutMessage(
          `Order ${orderData.orderId} created, but payment record failed: ${
            paymentData.message || "Please contact admin."
          }`
        );
      } else {
        setCheckoutMessage(
          `Order placed! Order ID: ${orderData.orderId}. Payment status: Pending.`
        );
      }

      setCart([]);
      setShowCart(false);
      await refreshCustomerData();

    } catch (err) {
      setCheckoutMessage(err.message);
    } finally {
      setCheckoutLoading(false);
    }
  };

  // CREATE RETURN REQUEST
  const handleReturnRequest = async () => {
    if (!selectedOrder || !returnSKU || returnQuantity < 1) {
      setReturnMessage("Please select a product and quantity.");
      return;
    }

    try {
      setReturnLoading(true);
      setReturnMessage("");

      const response = await fetch(`${API}/returns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({
          orderId: selectedOrder.orderId,
          items: [{
            productSKU: returnSKU,
            quantity: Number(returnQuantity)
          }]
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Return request failed.");
      }

      setReturnMessage(
        `Return request submitted! ID: ${data.returnId}`
      );

      setReturnSKU("");
      setReturnQuantity(1);
      await refreshCustomerData();

    } catch (err) {
      setReturnMessage(err.message);
    } finally {
      setReturnLoading(false);
    }
  };

  const filteredProducts = products.filter(product => {
    const query = search.trim().toLowerCase();
    const name = product.name || "";
    const sku = product.SKU || product.productSKU || "";

    return `${name} ${sku}`.toLowerCase().includes(query);
  });

  const formatPrice = amount =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  const formatDate = date => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-PK", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  const getStatusIcon = status => {
    switch (String(status || "").toLowerCase()) {
      case "confirmed":
      case "completed":
      case "approved":
        return <CheckCircle size={16} />;
      case "shipped":
        return <Truck size={16} />;
      case "delivered":
        return <Package size={16} />;
      case "cancelled":
      case "rejected":
      case "failed":
        return <AlertCircle size={16} />;
      default:
        return <Clock size={16} />;
    }
  };

  const getStatusClass = status =>
    `status-${String(status || "pending").toLowerCase()}`;

  const getPaymentForOrder = orderId =>
    payments.find(payment => payment.orderId === orderId);

  const getReturnsForOrder = orderId =>
    returns.filter(returnItem => returnItem.orderId === orderId);

  return (
    <div className="customer-dashboard">
      <header className="customer-header">
        <h2>
          <ShoppingBag size={23} />
          StockFlow
        </h2>

        <div className="customer-user">
          <span>
            <User size={17} />
            Welcome, {user?.name || "Customer"}
          </span>

          <button
            className="cart-button"
            onClick={() => setShowCart(true)}
          >
            <ShoppingCart size={18} />
            Cart ({cartCount})
          </button>

          <button onClick={onLogout}>
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="customer-main">
        <div className="customer-welcome">
          <div>
            <h1>Customer Dashboard</h1>
            <p>Shop products and manage your StockFlow orders.</p>
          </div>
        </div>

        <div className="customer-tabs">
          <button
            className={activeTab === "products" ? "active" : ""}
            onClick={() => setActiveTab("products")}
          >
            <ShoppingBag size={17} />
            Products
          </button>

          <button
            className={activeTab === "orders" ? "active" : ""}
            onClick={() => {
              setActiveTab("orders");
              refreshCustomerData();
            }}
          >
            <ClipboardList size={17} />
            My Orders ({orders.length})
          </button>

          <button
            className={activeTab === "payments" ? "active" : ""}
            onClick={() => {
              setActiveTab("payments");
              fetchPayments();
            }}
          >
            <CreditCard size={17} />
            Payments
          </button>

          <button
            className={activeTab === "returns" ? "active" : ""}
            onClick={() => {
              setActiveTab("returns");
              fetchReturns();
            }}
          >
            <RotateCcw size={17} />
            My Returns ({returns.length})
          </button>
        </div>

        {activeTab === "products" && (
          <section>
            <div className="customer-search">
              <Search size={19} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
              />
            </div>

            {loading && <p>Loading products...</p>}
            {error && <p className="customer-error">{error}</p>}

            {!loading && !error && (
              <div className="customer-products">
                {filteredProducts.map(product => (
                  <div
                    className="customer-product-card"
                    key={product._id}
                  >
                    <div className="product-icon">
                      <Package size={28} />
                    </div>

                    <h3>{product.name}</h3>
                    <p>SKU: {product.SKU || product.productSKU || "N/A"}</p>

                    <strong>{formatPrice(product.price)}</strong>

                    <button
                      className="add-cart-button"
                      onClick={() => addToCart(product)}
                    >
                      <Plus size={17} />
                      Add to Cart
                    </button>
                  </div>
                ))}

                {filteredProducts.length === 0 && (
                  <p>No products found.</p>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === "orders" && (
          <section className="customer-orders-section">
            <div className="orders-heading">
              <div>
                <h2>My Orders</h2>
                <p>View purchases and order status.</p>
              </div>

              <button
                className="refresh-orders"
                onClick={refreshCustomerData}
                disabled={ordersLoading}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {ordersLoading && <p>Loading your orders...</p>}
            {ordersError && (
              <p className="customer-error">{ordersError}</p>
            )}

            {!ordersLoading && !ordersError && orders.length === 0 && (
              <div className="empty-orders">
                <ClipboardList size={42} />
                <h3>No orders yet</h3>
                <p>Your placed orders will appear here.</p>
                <button onClick={() => setActiveTab("products")}>
                  Browse Products
                </button>
              </div>
            )}

            {!ordersLoading && !ordersError && orders.length > 0 && (
              <div className="customer-orders">
                {orders.map(order => {
                  const payment = getPaymentForOrder(order.orderId);

                  return (
                    <article
                      className="customer-order-card"
                      key={order._id || order.orderId}
                    >
                      <div className="order-card-top">
                        <div>
                          <span className="order-label">ORDER ID</span>
                          <h3>{order.orderId}</h3>
                        </div>

                        <span className={`order-status ${getStatusClass(order.status)}`}>
                          {getStatusIcon(order.status)}
                          {order.status || "pending"}
                        </span>
                      </div>

                      <div className="order-card-info">
                        <span>
                          <Clock size={15} />
                          {formatDate(order.orderDate)}
                        </span>

                        <span>
                          <Package size={15} />
                          {order.items?.reduce(
                            (total, item) => total + Number(item.quantity || 0),
                            0
                          ) || 0} items
                        </span>
                      </div>

                      <p>
                        Payment: {payment?.paymentStatus || "Not recorded"}
                      </p>

                      <div className="order-card-bottom">
                        <div>
                          <span>Total Amount</span>
                          <strong>{formatPrice(order.totalAmount)}</strong>
                        </div>

                        <button onClick={() => {
                          setSelectedOrder(order);
                          setReturnMessage("");
                        }}>
                          View Details
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "payments" && (
          <section className="customer-orders-section">
            <div className="orders-heading">
              <div>
                <h2>Payment History</h2>
                <p>Check payment records for your orders.</p>
              </div>

              <button
                className="refresh-orders"
                onClick={fetchPayments}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {payments.length === 0 ? (
              <div className="empty-orders">
                <CreditCard size={42} />
                <h3>No payment records</h3>
                <p>Your payment records will appear here after checkout.</p>
              </div>
            ) : (
              <div className="customer-orders">
                {payments.map(payment => (
                  <article className="customer-order-card" key={payment._id || payment.paymentId}>
                    <div className="order-card-top">
                      <div>
                        <span className="order-label">PAYMENT ID</span>
                        <h3>{payment.paymentId}</h3>
                      </div>

                      <span className={`order-status ${getStatusClass(payment.paymentStatus)}`}>
                        {getStatusIcon(payment.paymentStatus)}
                        {payment.paymentStatus}
                      </span>
                    </div>

                    <p>Order: {payment.orderId}</p>
                    <p>Method: {payment.paymentMethod}</p>
                    <p>Date: {formatDate(payment.paymentDate)}</p>

                    <div className="order-card-bottom">
                      <div>
                        <span>Amount</span>
                        <strong>{formatPrice(payment.amount)}</strong>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "returns" && (
          <section className="customer-orders-section">
            <div className="orders-heading">
              <div>
                <h2>My Returns</h2>
                <p>Track your return and refund requests.</p>
              </div>

              <button
                className="refresh-orders"
                onClick={fetchReturns}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {returns.length === 0 ? (
              <div className="empty-orders">
                <RotateCcw size={42} />
                <h3>No return requests</h3>
                <p>Your submitted return requests will appear here.</p>
              </div>
            ) : (
              <div className="customer-orders">
                {returns.map(item => (
                  <article className="customer-order-card" key={item._id || item.returnId}>
                    <div className="order-card-top">
                      <div>
                        <span className="order-label">RETURN ID</span>
                        <h3>{item.returnId}</h3>
                      </div>

                      <span className={`order-status ${getStatusClass(item.returnStatus)}`}>
                        {getStatusIcon(item.returnStatus)}
                        {item.returnStatus}
                      </span>
                    </div>

                    <p>Order: {item.orderId}</p>
                    <p>Refund status: {item.refundStatus}</p>

                    {(item.items || []).map((product, index) => (
                      <p key={`${product.productSKU}-${index}`}>
                        {product.productName || product.productSKU} — Qty: {product.quantity}
                      </p>
                    ))}

                    <span>{formatDate(item.createdAt)}</span>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {showCart && (
        <div className="cart-overlay" onClick={() => setShowCart(false)}>
          <div className="cart-panel" onClick={e => e.stopPropagation()}>
            <div className="cart-heading">
              <h2><ShoppingCart size={22} /> Shopping Cart</h2>
              <button className="close-cart" onClick={() => setShowCart(false)}>
                <X size={21} />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-cart">Your cart is empty.</p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => (
                    <div className="cart-item" key={item._id}>
                      <div className="cart-item-info">
                        <h3>{item.name}</h3>
                        <p>{formatPrice(item.price)}</p>
                      </div>

                      <div className="quantity-controls">
                        <button onClick={() => updateQuantity(item._id, -1)}>
                          <Minus size={15} />
                        </button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item._id, 1)}>
                          <Plus size={15} />
                        </button>
                      </div>

                      <button
                        className="remove-cart-item"
                        onClick={() => removeFromCart(item._id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="cart-total">
                  <span>Total</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>

                <label className="payment-method-label">
                  Payment Method
                </label>

                <select
                  className="payment-method-select"
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card (record only)</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>

                {checkoutMessage && (
                  <p className="checkout-message">{checkoutMessage}</p>
                )}

                <button
                  className="checkout-button"
                  onClick={handleCheckout}
                  disabled={checkoutLoading || cart.length === 0}
                >
                  {checkoutLoading ? "Processing..." : "Place Order"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="cart-overlay" onClick={() => setSelectedOrder(null)}>
          <div
            className="order-detail-panel"
            onClick={e => e.stopPropagation()}
          >
            <div className="cart-heading">
              <h2>Order Details</h2>
              <button
                className="close-cart"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={21} />
              </button>
            </div>

            <div className="order-detail-content">
              <p><strong>Order ID:</strong> {selectedOrder.orderId}</p>
              <p><strong>Date:</strong> {formatDate(selectedOrder.orderDate)}</p>
              <p><strong>Status:</strong> {selectedOrder.status}</p>

              <h3>Purchased Products</h3>

              {(selectedOrder.items || []).map((item, index) => (
                <div className="order-detail-item" key={`${item.productSKU}-${index}`}>
                  <div>
                    <strong>{item.productName}</strong>
                    <p>SKU: {item.productSKU}</p>
                    <p>Quantity: {item.quantity}</p>
                  </div>

                  <strong>
                    {formatPrice(Number(item.unitPrice) * Number(item.quantity))}
                  </strong>
                </div>
              ))}

              <div className="order-detail-total">
                <span>Total Amount</span>
                <strong>{formatPrice(selectedOrder.totalAmount)}</strong>
              </div>

              {selectedOrder.status === "delivered" && (
                <div className="return-form">
                  <h3><RotateCcw size={18} /> Request a Return</h3>

                  <label>Product</label>
                  <select
                    value={returnSKU}
                    onChange={e => {
                      setReturnSKU(e.target.value);
                      setReturnQuantity(1);
                    }}
                  >
                    <option value="">Select product</option>
                    {(selectedOrder.items || []).map((item, index) => (
                      <option
                        key={`${item.productSKU}-${index}`}
                        value={item.productSKU}
                      >
                        {item.productName} ({item.productSKU})
                      </option>
                    ))}
                  </select>

                  <label>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    max={
                      selectedOrder.items?.find(
                        item => item.productSKU === returnSKU
                      )?.quantity || 1
                    }
                    value={returnQuantity}
                    onChange={e => setReturnQuantity(Number(e.target.value))}
                  />

                  <button
                    className="checkout-button"
                    onClick={handleReturnRequest}
                    disabled={returnLoading || !returnSKU}
                  >
                    {returnLoading ? "Submitting..." : "Submit Return Request"}
                  </button>

                  {returnMessage && (
                    <p className="checkout-message">{returnMessage}</p>
                  )}
                </div>
              )}

              {selectedOrder.status !== "delivered" && (
                <p className="return-note">
                  Return requests are available after an order is delivered.
                </p>
              )}

              {getReturnsForOrder(selectedOrder.orderId).map(item => (
                <p key={item.returnId}>
                  Return {item.returnId}: {item.returnStatus}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerDashboard;
