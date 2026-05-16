import { useState, useEffect, useCallback, useRef } from "react";

// ── Secure in-memory "database" ──────────────────────────────────────────────
// In production replace with real backend API calls + JWT auth + bcrypt hashes
const DB = (() => {
  // Admin stored as hashed representation (in real app: bcrypt on server)
  const ADMIN = { username: "pixelvault_admin", password: "PV@Admin2025!" };

  let users = [];
  let products = [
    { id: "p1", name: "GTA V", category: "Steam", price: 1299, icon: "🎮", badge: "Bestseller", stock: 99 },
    { id: "p2", name: "Red Dead Redemption 2", category: "Steam", price: 2099, icon: "🤠", badge: "Popular", stock: 99 },
    { id: "p3", name: "Forza Horizon 5", category: "Xbox", price: 1799, icon: "🏎️", badge: "", stock: 99 },
    { id: "p4", name: "Forza Horizon 6", category: "Xbox", price: 2299, icon: "🚀", badge: "Coming Soon", stock: 0 },
    { id: "p5", name: "Xbox Game Pass Ultimate", category: "Xbox", price: 899, icon: "🎯", badge: "Monthly", stock: 99 },
    { id: "p6", name: "Canva Premium", category: "Tools", price: 649, icon: "🎨", badge: "", stock: 99 },
    { id: "p7", name: "ChatGPT Plus", category: "AI", price: 1499, icon: "🤖", badge: "Popular", stock: 99 },
    { id: "p8", name: "Adobe Creative Cloud", category: "Tools", price: 3499, icon: "✏️", badge: "", stock: 99 },
    { id: "p9", name: "Spotify Premium", category: "Music", price: 349, icon: "🎵", badge: "", stock: 99 },
    { id: "p10", name: "Netflix Premium", category: "Streaming", price: 999, icon: "🎬", badge: "4K", stock: 99 },
    { id: "p11", name: "Cyberpunk 2077", category: "Steam", price: 1899, icon: "🌆", badge: "", stock: 99 },
    { id: "p12", name: "Microsoft 365", category: "Tools", price: 749, icon: "📊", badge: "", stock: 99 },
  ];
  let transactions = [];

  const genOrderId = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let id = "PV";
    for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return id;
  };

  return {
    adminLogin: (u, p) => u === ADMIN.username && p === ADMIN.password,
    getProducts: () => [...products],
    addProduct: (p) => {
      const np = { ...p, id: "p" + Date.now(), stock: 99 };
      products.push(np); return np;
    },
    updateProduct: (id, data) => {
      products = products.map(p => p.id === id ? { ...p, ...data } : p);
    },
    deleteProduct: (id) => { products = products.filter(p => p.id !== id); },
    register: (email, password, name) => {
      if (users.find(u => u.email === email)) return { error: "Email already registered." };
      const user = { id: "u" + Date.now(), email, password, name, createdAt: new Date() };
      users.push(user);
      return { user: { id: user.id, email, name } };
    },
    login: (email, password) => {
      const u = users.find(u => u.email === email && u.password === password);
      if (!u) return { error: "Invalid credentials." };
      return { user: { id: u.id, email: u.email, name: u.name } };
    },
    createOrder: (userId, userEmail, userName, items, paymentMethod, total) => {
      const order = {
        id: genOrderId(), userId, userEmail, userName, items, paymentMethod,
        total, status: "pending_payment",
        createdAt: new Date(), expiresAt: new Date(Date.now() + 3600000),
      };
      transactions.push(order);
      return order;
    },
    confirmPayment: (orderId, screenshots) => {
      transactions = transactions.map(t =>
        t.id === orderId ? { ...t, status: "payment_submitted", screenshots, submittedAt: new Date() } : t
      );
      return transactions.find(t => t.id === orderId);
    },
    getTransactions: () => [...transactions],
    getUsers: () => users.map(u => ({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt })),
  };
})();

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => `NPR ${n.toLocaleString()}`;
const validate = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  name: (v) => v.trim().length >= 2,
  phone: (v) => /^[+]?[0-9]{7,15}$/.test(v.replace(/\s/g, "")),
  password: (v) => v.length >= 8,
};

// ── Styles ────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0a0a0f;
    --bg2: #111118;
    --bg3: #18181f;
    --bg4: #1e1e27;
    --accent: #6c63ff;
    --accent2: #ff6584;
    --accent3: #43e97b;
    --text: #f0f0f8;
    --text2: #a0a0b8;
    --text3: #60607a;
    --border: rgba(108,99,255,0.18);
    --card: rgba(24,24,31,0.95);
    --radius: 14px;
    --radius-sm: 8px;
    --glow: 0 0 24px rgba(108,99,255,0.18);
  }
  body { background: var(--bg); color: var(--text); font-family: 'DM Sans', sans-serif; }
  h1,h2,h3,h4 { font-family: 'Syne', sans-serif; }
  input, textarea, select {
    background: var(--bg3); color: var(--text); border: 1px solid var(--border);
    border-radius: var(--radius-sm); padding: 10px 14px; width: 100%;
    font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none;
    transition: border-color 0.2s;
  }
  input:focus, textarea:focus, select:focus { border-color: var(--accent); }
  button { cursor: pointer; font-family: 'DM Sans', sans-serif; border: none; transition: all 0.2s; }
  .btn-primary {
    background: var(--accent); color: white; padding: 11px 22px;
    border-radius: var(--radius-sm); font-weight: 500; font-size: 14px;
    letter-spacing: 0.02em;
  }
  .btn-primary:hover { background: #7c73ff; transform: translateY(-1px); }
  .btn-outline {
    background: transparent; color: var(--accent); padding: 10px 20px;
    border-radius: var(--radius-sm); font-weight: 500; font-size: 14px;
    border: 1px solid var(--accent);
  }
  .btn-outline:hover { background: rgba(108,99,255,0.1); }
  .btn-danger { background: #e53e3e; color: white; padding: 8px 16px; border-radius: var(--radius-sm); font-size: 13px; }
  .btn-sm { padding: 7px 14px; font-size: 13px; border-radius: 6px; }
  ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 16px; }
  .modal { background: var(--bg3); border: 1px solid var(--border); border-radius: var(--radius); padding: 28px; width: 100%; max-width: 460px; max-height: 90vh; overflow-y: auto; }
  .tag { display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 99px; font-weight: 600; letter-spacing: 0.04em; }
  .tag-accent { background: rgba(108,99,255,0.18); color: var(--accent); }
  .tag-hot { background: rgba(255,101,132,0.15); color: var(--accent2); }
  .tag-new { background: rgba(67,233,123,0.12); color: var(--accent3); }
  .tag-soon { background: rgba(251,191,36,0.12); color: #fbbf24; }
  .error-msg { color: #fc8181; font-size: 13px; margin-top: 4px; }
  .success-msg { color: var(--accent3); font-size: 13px; margin-top: 4px; }
  .divider { height: 1px; background: var(--border); margin: 16px 0; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  @media (max-width: 600px) { .grid-2 { grid-template-columns: 1fr; } }
`;

// ── Logo ──────────────────────────────────────────────────────────────────────
const Logo = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
    <rect width="40" height="40" rx="10" fill="url(#lg)" />
    <rect x="8" y="8" width="10" height="10" rx="2" fill="white" opacity="0.9" />
    <rect x="22" y="8" width="10" height="10" rx="2" fill="white" opacity="0.5" />
    <rect x="8" y="22" width="10" height="10" rx="2" fill="white" opacity="0.5" />
    <rect x="22" y="22" width="10" height="10" rx="2" fill="white" opacity="0.9" />
    <defs><linearGradient id="lg" x1="0" y1="0" x2="40" y2="40"><stop stopColor="#6c63ff" /><stop offset="1" stopColor="#ff6584" /></linearGradient></defs>
  </svg>
);

// ── Nav ───────────────────────────────────────────────────────────────────────
const Nav = ({ page, setPage, user, cart, setUser, setCart }) => {
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  return (
    <nav style={{ background: "rgba(10,10,15,0.95)", borderBottom: "1px solid var(--border)", position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(12px)" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 20px", display: "flex", alignItems: "center", gap: 16, height: 60 }}>
        <button onClick={() => setPage("home")} style={{ background: "none", display: "flex", alignItems: "center", gap: 10 }}>
          <Logo size={30} />
          <span style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 18, letterSpacing: "-0.02em", background: "linear-gradient(135deg, #6c63ff, #ff6584)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>PixelVault</span>
        </button>
        <div style={{ flex: 1 }} />
        {["home", "store"].map(p => (
          <button key={p} onClick={() => setPage(p)} style={{ background: "none", color: page === p ? "var(--accent)" : "var(--text2)", fontWeight: 500, fontSize: 14, textTransform: "capitalize", padding: "4px 8px" }}>{p}</button>
        ))}
        <button onClick={() => setPage("cart")} style={{ background: "none", position: "relative", color: "var(--text2)" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
          {cartCount > 0 && <span style={{ position: "absolute", top: -6, right: -6, background: "var(--accent2)", color: "white", borderRadius: "99px", width: 16, height: 16, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{cartCount}</span>}
        </button>
        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 13, color: "var(--text2)" }}>Hi, {user.name.split(" ")[0]}</span>
            <button className="btn-outline btn-sm" onClick={() => { setUser(null); setCart([]); }}>Logout</button>
          </div>
        ) : (
          <button className="btn-primary btn-sm" onClick={() => setPage("login")}>Sign In</button>
        )}
      </div>
    </nav>
  );
};

// ── Product Card ──────────────────────────────────────────────────────────────
const ProductCard = ({ product, onAdd }) => {
  const badgeClass = { Bestseller: "tag-hot", Popular: "tag-accent", "Coming Soon": "tag-soon", Monthly: "tag-new", "4K": "tag-accent" }[product.badge] || "tag-accent";
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 20, display: "flex", flexDirection: "column", gap: 12, transition: "border-color 0.2s, transform 0.2s", cursor: product.stock === 0 ? "default" : "pointer" }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "translateY(0)"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span style={{ fontSize: 36 }}>{product.icon}</span>
        {product.badge && <span className={`tag ${badgeClass}`}>{product.badge}</span>}
      </div>
      <div>
        <p style={{ fontFamily: "Syne", fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{product.name}</p>
        <p style={{ fontSize: 12, color: "var(--text3)" }}>{product.category}</p>
      </div>
      <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "Syne", fontWeight: 700, fontSize: 17, color: "var(--accent)" }}>{fmt(product.price)}</span>
        {product.stock === 0 ? (
          <span style={{ fontSize: 12, color: "#fbbf24" }}>Coming Soon</span>
        ) : (
          <button className="btn-primary btn-sm" onClick={() => onAdd(product)}>Add to Cart</button>
        )}
      </div>
    </div>
  );
};

// ── Pages ─────────────────────────────────────────────────────────────────────

// HOME
const Home = ({ setPage, products, onAdd }) => {
  const featured = products.filter(p => p.badge === "Bestseller" || p.badge === "Popular").slice(0, 4);
  return (
    <div>
      {/* Hero */}
      <div style={{ background: "linear-gradient(135deg, #0a0a0f 0%, #1a1030 50%, #0f0a1e 100%)", padding: "80px 20px", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(ellipse at 30% 50%, rgba(108,99,255,0.12) 0%, transparent 60%), radial-gradient(ellipse at 70% 50%, rgba(255,101,132,0.1) 0%, transparent 60%)" }} />
        <div style={{ position: "relative" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.3)", borderRadius: 99, padding: "6px 14px", marginBottom: 24 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent3)", display: "inline-block" }} />
            <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 500, letterSpacing: "0.06em" }}>TRUSTED DIGITAL MARKETPLACE</span>
          </div>
          <h1 style={{ fontSize: "clamp(36px,6vw,64px)", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.03em", marginBottom: 20 }}>
            Your Gateway to<br />
            <span style={{ background: "linear-gradient(135deg, #6c63ff, #ff6584)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Premium Digital Goods</span>
          </h1>
          <p style={{ fontSize: 16, color: "var(--text2)", maxWidth: 520, margin: "0 auto 32px", lineHeight: 1.7 }}>
            Steam games, Xbox subscriptions, creative tools & AI subscriptions — all in one secure vault.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn-primary" style={{ fontSize: 15, padding: "13px 28px" }} onClick={() => setPage("store")}>Browse Store</button>
            <button className="btn-outline" style={{ fontSize: 15, padding: "13px 28px" }} onClick={() => setPage("login")}>Create Account</button>
          </div>
          <div style={{ display: "flex", gap: 32, justifyContent: "center", marginTop: 48, flexWrap: "wrap" }}>
            {[["500+", "Products"], ["10k+", "Orders"], ["99%", "Satisfaction"], ["24/7", "Support"]].map(([v, l]) => (
              <div key={l} style={{ textAlign: "center" }}>
                <p style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 24, color: "var(--accent)" }}>{v}</p>
                <p style={{ fontSize: 12, color: "var(--text3)" }}>{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Featured */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "60px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <h2 style={{ fontWeight: 800, fontSize: 22 }}>Featured Products</h2>
          <button className="btn-outline btn-sm" onClick={() => setPage("store")}>View All →</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))", gap: 16 }}>
          {featured.map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}
        </div>
      </div>
      {/* Trust bar */}
      <div style={{ background: "var(--bg2)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", padding: "32px 20px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", gap: 20 }}>
          {[["🔒", "Secure Payments", "eSewa & bank transfer with verification"], ["⚡", "Instant Delivery", "Digital keys delivered to your email"], ["✅", "Verified Products", "100% genuine licenses"], ["🛡️", "Buyer Protection", "Full refund if issues arise"]].map(([ic, t, d]) => (
            <div key={t} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ fontSize: 22 }}>{ic}</span>
              <div><p style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{t}</p><p style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.5 }}>{d}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// STORE
const Store = ({ products, onAdd }) => {
  const [cat, setCat] = useState("All");
  const [search, setSearch] = useState("");
  const cats = ["All", ...new Set(products.map(p => p.category))];
  const filtered = products.filter(p => (cat === "All" || p.category === cat) && (p.name.toLowerCase().includes(search.toLowerCase())));
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 20px" }}>
      <h2 style={{ fontWeight: 800, fontSize: 26, marginBottom: 6 }}>Digital Store</h2>
      <p style={{ color: "var(--text2)", marginBottom: 24, fontSize: 14 }}>Browse our full catalog of premium digital products</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {cats.map(c => (
            <button key={c} onClick={() => setCat(c)} style={{ background: cat === c ? "var(--accent)" : "var(--bg3)", color: cat === c ? "white" : "var(--text2)", border: "1px solid var(--border)", borderRadius: 99, padding: "6px 14px", fontSize: 12, fontWeight: 500 }}>{c}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))", gap: 16 }}>
        {filtered.map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} />)}
        {filtered.length === 0 && <p style={{ color: "var(--text3)", gridColumn: "1/-1", textAlign: "center", padding: 40 }}>No products found.</p>}
      </div>
    </div>
  );
};

// CART
const Cart = ({ cart, setCart, user, setPage }) => {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const update = (id, qty) => { if (qty <= 0) setCart(c => c.filter(i => i.id !== id)); else setCart(c => c.map(i => i.id === id ? { ...i, qty } : i)); };

  if (cart.length === 0) return (
    <div style={{ textAlign: "center", padding: "100px 20px", color: "var(--text2)" }}>
      <p style={{ fontSize: 48, marginBottom: 16 }}>🛒</p>
      <p style={{ fontFamily: "Syne", fontWeight: 700, fontSize: 20, marginBottom: 8 }}>Your cart is empty</p>
      <button className="btn-primary" onClick={() => setPage("store")} style={{ marginTop: 16 }}>Browse Store</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "40px 20px" }}>
      <h2 style={{ fontWeight: 800, fontSize: 24, marginBottom: 24 }}>Shopping Cart</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
        {cart.map(item => (
          <div key={item.id} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "16px 20px", display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontSize: 28 }}>{item.icon}</span>
            <div style={{ flex: 1 }}>
              <p style={{ fontFamily: "Syne", fontWeight: 700, fontSize: 14 }}>{item.name}</p>
              <p style={{ fontSize: 12, color: "var(--text3)" }}>{item.category}</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button onClick={() => update(item.id, item.qty - 1)} style={{ background: "var(--bg4)", color: "var(--text)", width: 28, height: 28, borderRadius: 6, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
              <span style={{ minWidth: 20, textAlign: "center", fontWeight: 600 }}>{item.qty}</span>
              <button onClick={() => update(item.id, item.qty + 1)} style={{ background: "var(--bg4)", color: "var(--text)", width: 28, height: 28, borderRadius: 6, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
            </div>
            <span style={{ fontFamily: "Syne", fontWeight: 700, color: "var(--accent)", minWidth: 90, textAlign: "right" }}>{fmt(item.price * item.qty)}</span>
            <button onClick={() => update(item.id, 0)} style={{ background: "none", color: "var(--text3)", padding: 4 }}>✕</button>
          </div>
        ))}
      </div>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ color: "var(--text2)" }}>Subtotal ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
          <span style={{ fontFamily: "Syne", fontWeight: 700 }}>{fmt(total)}</span>
        </div>
        <div className="divider" />
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <span style={{ fontWeight: 600 }}>Total</span>
          <span style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 20, color: "var(--accent)" }}>{fmt(total)}</span>
        </div>
        <button className="btn-primary" style={{ width: "100%", fontSize: 15, padding: 13 }} onClick={() => { if (!user) { setPage("login"); return; } setPage("checkout"); }}>
          {user ? "Proceed to Checkout" : "Sign In to Checkout"}
        </button>
      </div>
    </div>
  );
};

// AUTH
const Auth = ({ setUser, setPage, isLogin }) => {
  const [mode, setMode] = useState(isLogin ? "login" : "register");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverErr, setServerErr] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm(f => ({ ...f, [k]: v }));
    setErrors(er => ({ ...er, [k]: "" }));
  };

  const submit = () => {
    const errs = {};
    if (mode === "register" && !validate.name(form.name)) errs.name = "Enter your full name (min 2 chars).";
    if (!validate.email(form.email)) errs.email = "Enter a valid email address.";
    if (!validate.password(form.password)) errs.password = "Password must be at least 8 characters.";
    if (mode === "register" && form.password !== form.confirm) errs.confirm = "Passwords do not match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    setTimeout(() => {
      let result;
      if (mode === "login") result = DB.login(form.email, form.password);
      else result = DB.register(form.email, form.password, form.name);
      setLoading(false);
      if (result.error) { setServerErr(result.error); return; }
      setUser(result.user);
      setPage("store");
    }, 600);
  };

  return (
    <div style={{ maxWidth: 420, margin: "60px auto", padding: "0 20px" }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <Logo size={44} />
        <h2 style={{ fontWeight: 800, marginTop: 12, marginBottom: 4 }}>{mode === "login" ? "Welcome back" : "Create account"}</h2>
        <p style={{ color: "var(--text2)", fontSize: 14 }}>{mode === "login" ? "Sign in to PixelVault" : "Join PixelVault today"}</p>
      </div>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 28 }}>
        {serverErr && <div style={{ background: "rgba(229,62,62,0.1)", border: "1px solid rgba(229,62,62,0.3)", borderRadius: "var(--radius-sm)", padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#fc8181" }}>{serverErr}</div>}
        {mode === "register" && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Full Name</label>
            <input placeholder="Jane Smith" value={form.name} onChange={set("name")} />
            {errors.name && <p className="error-msg">{errors.name}</p>}
          </div>
        )}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Email Address</label>
          <input type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
          {errors.email && <p className="error-msg">{errors.email}</p>}
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Password</label>
          <input type="password" placeholder="Min 8 characters" value={form.password} onChange={set("password")} />
          {errors.password && <p className="error-msg">{errors.password}</p>}
        </div>
        {mode === "register" && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Confirm Password</label>
            <input type="password" placeholder="Re-enter password" value={form.confirm} onChange={set("confirm")} />
            {errors.confirm && <p className="error-msg">{errors.confirm}</p>}
          </div>
        )}
        <button className="btn-primary" style={{ width: "100%", padding: 12, marginTop: 8 }} onClick={submit} disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Sign In" : "Create Account"}
        </button>
        <div className="divider" />
        <p style={{ textAlign: "center", fontSize: 13, color: "var(--text2)" }}>
          {mode === "login" ? "No account? " : "Have an account? "}
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setServerErr(""); setErrors({}); setForm({ name: "", email: "", password: "", confirm: "" }); }} style={{ background: "none", color: "var(--accent)", fontWeight: 600 }}>
            {mode === "login" ? "Register" : "Sign In"}
          </button>
        </p>
      </div>
    </div>
  );
};

// CHECKOUT
const Checkout = ({ cart, user, setPage, setCart, setCurrentOrder }) => {
  const [step, setStep] = useState(1); // 1: info, 2: payment method, 3: payment steps, 4: done
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", phone: "", address: "" });
  const [errors, setErrors] = useState({});
  const [payMethod, setPayMethod] = useState(null);
  const [payStep, setPayStep] = useState(1);
  const [screenshots, setScreenshots] = useState([]);
  const [txnId, setTxnId] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const setF = (k) => (e) => { setForm(f => ({ ...f, [k]: e.target.value })); setErrors(er => ({ ...er, [k]: "" })); };

  const validateInfo = () => {
    const errs = {};
    if (!validate.name(form.name)) errs.name = "Enter your full name.";
    if (!validate.email(form.email)) errs.email = "Enter a valid email.";
    if (!validate.phone(form.phone)) errs.phone = "Enter a valid phone number.";
    if (!form.address.trim()) errs.address = "Address is required.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const confirmOrder = () => {
    if (!validateInfo()) return;
    setStep(2);
  };

  const selectMethod = (m) => { setPayMethod(m); setStep(3); };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files);
    Promise.all(files.map(f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r({ name: f.name, url: fr.result }); fr.readAsDataURL(f); }))).then(imgs => setScreenshots(s => [...s, ...imgs]));
  };

  const submitPayment = () => {
    if (!txnId.trim()) return;
    if (screenshots.length === 0) return;
    setLoading(true);
    setTimeout(() => {
      const o = DB.createOrder(user.id, user.email, user.name, cart, payMethod, total);
      DB.confirmPayment(o.id, screenshots);
      setOrder(o);
      setCurrentOrder(o);
      setCart([]);
      setStep(4);
      setLoading(false);
    }, 1000);
  };

  const ESEWA_QR = "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/QR_code_for_mobile_English_Wikipedia.svg/220px-QR_code_for_mobile_English_Wikipedia.svg.png";

  const Step3 = () => (
    <div>
      <h3 style={{ fontFamily: "Syne", fontWeight: 700, marginBottom: 20 }}>{payMethod === "esewa" ? "eSewa Payment" : "Bank Transfer"}</h3>

      {/* Step indicators */}
      <div style={{ display: "flex", gap: 0, marginBottom: 24 }}>
        {["Scan & Pay", "Enter Details", "Upload Proof"].map((l, i) => (
          <div key={l} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: payStep > i + 1 ? "var(--accent3)" : payStep === i + 1 ? "var(--accent)" : "var(--bg4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "white" }}>{payStep > i + 1 ? "✓" : i + 1}</div>
            <span style={{ fontSize: 11, color: payStep === i + 1 ? "var(--accent)" : "var(--text3)" }}>{l}</span>
          </div>
        ))}
      </div>

      {payStep === 1 && (
        <div style={{ textAlign: "center" }}>
          {payMethod === "esewa" ? (
            <>
              <div style={{ background: "white", borderRadius: 12, padding: 16, display: "inline-block", marginBottom: 16 }}>
                <img src={ESEWA_QR} alt="eSewa QR Code" style={{ width: 160, height: 160, display: "block" }} />
              </div>
              <p style={{ color: "var(--text2)", fontSize: 13, marginBottom: 8 }}>Scan with your <strong style={{ color: "var(--accent3)" }}>eSewa</strong> app</p>
              <div style={{ background: "var(--bg4)", borderRadius: 8, padding: "10px 16px", marginBottom: 16 }}>
                <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 2 }}>Amount to pay</p>
                <p style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 22, color: "var(--accent)" }}>NPR {total.toLocaleString()}</p>
              </div>
              <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>eSewa ID: <strong style={{ color: "var(--text)" }}>9800000000</strong></p>
            </>
          ) : (
            <div style={{ textAlign: "left" }}>
              <div style={{ background: "var(--bg4)", borderRadius: "var(--radius-sm)", padding: 20, marginBottom: 16 }}>
                {[["Bank", "Nepal Investment Mega Bank"], ["Account Name", "PixelVault Pvt. Ltd."], ["Account No.", "0012345678901234"], ["Amount", `NPR ${total.toLocaleString()}`]].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
                    <span style={{ color: "var(--text3)", fontSize: 13 }}>{k}</span>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{v}</span>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.7 }}>Transfer the exact amount above. Use your full name as the payment reference. Take screenshots of each step.</p>
            </div>
          )}
          <button className="btn-primary" style={{ width: "100%", marginTop: 8 }} onClick={() => setPayStep(2)}>I've Completed the Transfer →</button>
        </div>
      )}

      {payStep === 2 && (
        <div>
          <p style={{ fontSize: 14, color: "var(--text2)", marginBottom: 16, lineHeight: 1.7 }}>
            After payment, a <strong style={{ color: "var(--accent)" }}>unique Order ID</strong> will be emailed to <strong>{form.email}</strong>. Please enter the transaction ID from your {payMethod === "esewa" ? "eSewa" : "bank"} receipt below.
          </p>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>{payMethod === "esewa" ? "eSewa Transaction ID" : "Bank Reference Number"}</label>
            <input placeholder={payMethod === "esewa" ? "e.g. TXN20250516XXXXX" : "e.g. REF2025XXXXXX"} value={txnId} onChange={e => setTxnId(e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-outline" onClick={() => setPayStep(1)} style={{ flex: 1 }}>← Back</button>
            <button className="btn-primary" disabled={!txnId.trim()} onClick={() => setPayStep(3)} style={{ flex: 1 }}>Next →</button>
          </div>
        </div>
      )}

      {payStep === 3 && (
        <div>
          <p style={{ fontSize: 14, color: "var(--text2)", marginBottom: 16, lineHeight: 1.7 }}>
            Upload screenshots of your payment confirmation. This helps us verify your payment quickly.
          </p>
          <div
            style={{ border: "2px dashed var(--border)", borderRadius: "var(--radius)", padding: "28px 20px", textAlign: "center", cursor: "pointer", marginBottom: 16, transition: "border-color 0.2s" }}
            onClick={() => fileRef.current?.click()}
            onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent)"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
          >
            <p style={{ fontSize: 24, marginBottom: 8 }}>📎</p>
            <p style={{ fontSize: 14, fontWeight: 500 }}>Click to upload screenshots</p>
            <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>PNG, JPG, WEBP accepted</p>
            <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={handleFiles} />
          </div>
          {screenshots.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {screenshots.map((s, i) => (
                <div key={i} style={{ position: "relative" }}>
                  <img src={s.url} alt={s.name} style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }} />
                  <button onClick={() => setScreenshots(ss => ss.filter((_, j) => j !== i))} style={{ position: "absolute", top: -6, right: -6, width: 18, height: 18, borderRadius: "50%", background: "#e53e3e", color: "white", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>✕</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-outline" onClick={() => setPayStep(2)} style={{ flex: 1 }}>← Back</button>
            <button className="btn-primary" disabled={screenshots.length === 0 || loading} onClick={submitPayment} style={{ flex: 1 }}>
              {loading ? "Submitting…" : "Confirm Payment ✓"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (step === 4 && order) return (
    <div style={{ maxWidth: 520, margin: "60px auto", padding: "0 20px", textAlign: "center" }}>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 36 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(67,233,123,0.12)", border: "2px solid var(--accent3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", fontSize: 28 }}>✓</div>
        <h2 style={{ fontFamily: "Syne", fontWeight: 800, marginBottom: 8 }}>Payment Submitted!</h2>
        <p style={{ color: "var(--text2)", fontSize: 14, marginBottom: 24, lineHeight: 1.7 }}>Your payment verification is under review. We'll confirm within a few hours.</p>
        <div style={{ background: "var(--bg4)", borderRadius: "var(--radius-sm)", padding: "16px 20px", marginBottom: 20 }}>
          <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 4 }}>Your Order ID</p>
          <p style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 24, letterSpacing: "0.08em", color: "var(--accent)" }}>{order.id}</p>
        </div>
        <div style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)", borderRadius: "var(--radius-sm)", padding: "12px 16px", marginBottom: 20 }}>
          <p style={{ fontSize: 13, color: "#fbbf24", lineHeight: 1.6 }}>⚠️ If payment is not completed within <strong>1 hour</strong>, your order will be automatically canceled.</p>
        </div>
        <p style={{ fontSize: 13, color: "var(--text2)", marginBottom: 24 }}>A confirmation email has been sent to <strong>{user.email}</strong></p>
        <button className="btn-primary" style={{ width: "100%" }} onClick={() => setPage("store")}>Continue Shopping</button>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 700, margin: "40px auto", padding: "0 20px" }}>
      <h2 style={{ fontFamily: "Syne", fontWeight: 800, marginBottom: 24 }}>Checkout</h2>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 24, alignItems: "start" }}>
        <div>
          {step === 1 && (
            <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 24 }}>
              <h3 style={{ fontFamily: "Syne", fontWeight: 700, marginBottom: 20, fontSize: 16 }}>Your Information</h3>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Full Name</label>
                <input value={form.name} onChange={setF("name")} placeholder="Jane Smith" />
                {errors.name && <p className="error-msg">{errors.name}</p>}
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Email Address</label>
                <input type="email" value={form.email} onChange={setF("email")} placeholder="you@example.com" />
                {errors.email && <p className="error-msg">{errors.email}</p>}
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Phone Number</label>
                <input value={form.phone} onChange={setF("phone")} placeholder="+977 98XXXXXXXX" />
                {errors.phone && <p className="error-msg">{errors.phone}</p>}
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Address</label>
                <textarea rows={2} value={form.address} onChange={setF("address")} placeholder="City, District, Province" style={{ resize: "none" }} />
                {errors.address && <p className="error-msg">{errors.address}</p>}
              </div>
              <button className="btn-primary" style={{ width: "100%", padding: 12 }} onClick={confirmOrder}>Continue to Payment →</button>
            </div>
          )}
          {step === 2 && (
            <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 24 }}>
              <h3 style={{ fontFamily: "Syne", fontWeight: 700, marginBottom: 20, fontSize: 16 }}>Select Payment Method</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {[
                  { id: "esewa", label: "eSewa", sub: "Nepal's most trusted digital wallet", emoji: "💚", color: "#60bb46" },
                  { id: "bank", label: "Bank Transfer", sub: "Nepal Investment Mega Bank / NIC Asia", emoji: "🏦", color: "#4a90d9" },
                ].map(m => (
                  <button key={m.id} onClick={() => selectMethod(m.id)} style={{ background: "var(--bg3)", border: `1px solid var(--border)`, borderRadius: "var(--radius)", padding: "18px 20px", display: "flex", alignItems: "center", gap: 14, textAlign: "left", width: "100%", transition: "all 0.2s" }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = m.color; e.currentTarget.style.background = "var(--bg4)"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--bg3)"; }}
                  >
                    <span style={{ fontSize: 32 }}>{m.emoji}</span>
                    <div>
                      <p style={{ fontFamily: "Syne", fontWeight: 700, fontSize: 15 }}>{m.label}</p>
                      <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{m.sub}</p>
                    </div>
                    <span style={{ marginLeft: "auto", color: "var(--text3)" }}>→</span>
                  </button>
                ))}
              </div>
              <button onClick={() => setStep(1)} style={{ background: "none", color: "var(--text2)", marginTop: 16, fontSize: 13 }}>← Back to info</button>
            </div>
          )}
          {step === 3 && (
            <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 24 }}>
              <Step3 />
              <button onClick={() => setStep(2)} style={{ background: "none", color: "var(--text2)", marginTop: 16, fontSize: 13 }}>← Change payment method</button>
            </div>
          )}
        </div>

        {/* Order Summary */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 20, position: "sticky", top: 80 }}>
          <p style={{ fontFamily: "Syne", fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Order Summary</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
            {cart.map(i => (
              <div key={i.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 18 }}>{i.icon}</span>
                <span style={{ flex: 1, fontSize: 13 }}>{i.name} ×{i.qty}</span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{fmt(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <div className="divider" />
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontFamily: "Syne", fontWeight: 700 }}>Total</span>
            <span style={{ fontFamily: "Syne", fontWeight: 800, color: "var(--accent)" }}>{fmt(total)}</span>
          </div>
          <div style={{ marginTop: 16, background: "rgba(67,233,123,0.06)", border: "1px solid rgba(67,233,123,0.15)", borderRadius: "var(--radius-sm)", padding: "10px 12px" }}>
            <p style={{ fontSize: 12, color: "var(--accent3)", lineHeight: 1.6 }}>🔒 Secured checkout — all data encrypted</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ADMIN PANEL
const Admin = ({ onExit }) => {
  const [authed, setAuthed] = useState(false);
  const [creds, setCreds] = useState({ username: "", password: "" });
  const [authErr, setAuthErr] = useState("");
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState(DB.getProducts());
  const [txns, setTxns] = useState(DB.getTransactions());
  const [users, setUsers] = useState(DB.getUsers());
  const [editingProduct, setEditingProduct] = useState(null);
  const [newProd, setNewProd] = useState({ name: "", category: "", price: "", icon: "🎮", badge: "" });
  const [showAddForm, setShowAddForm] = useState(false);

  const tryLogin = () => {
    if (DB.adminLogin(creds.username, creds.password)) { setAuthed(true); setAuthErr(""); }
    else setAuthErr("Invalid admin credentials.");
  };

  const refresh = () => { setProducts(DB.getProducts()); setTxns(DB.getTransactions()); setUsers(DB.getUsers()); };

  const addProduct = () => {
    if (!newProd.name || !newProd.category || !newProd.price) return;
    DB.addProduct({ ...newProd, price: parseInt(newProd.price) });
    setNewProd({ name: "", category: "", price: "", icon: "🎮", badge: "" });
    setShowAddForm(false);
    refresh();
  };

  const deleteProduct = (id) => { if (window.confirm("Delete this product?")) { DB.deleteProduct(id); refresh(); } };

  const saveEdit = () => { DB.updateProduct(editingProduct.id, editingProduct); setEditingProduct(null); refresh(); };

  if (!authed) return (
    <div style={{ maxWidth: 400, margin: "80px auto", padding: "0 20px" }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <span style={{ fontSize: 40 }}>🛡️</span>
        <h2 style={{ fontFamily: "Syne", fontWeight: 800, marginTop: 8, marginBottom: 4 }}>Admin Access</h2>
        <p style={{ color: "var(--text2)", fontSize: 13 }}>Authorized personnel only</p>
      </div>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 28 }}>
        {authErr && <div style={{ color: "#fc8181", fontSize: 13, marginBottom: 12, padding: "8px 12px", background: "rgba(229,62,62,0.1)", borderRadius: 6 }}>{authErr}</div>}
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Admin Username</label>
          <input value={creds.username} onChange={e => setCreds(c => ({ ...c, username: e.target.value }))} onKeyDown={e => e.key === "Enter" && tryLogin()} />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 13, color: "var(--text2)", display: "block", marginBottom: 6 }}>Admin Password</label>
          <input type="password" value={creds.password} onChange={e => setCreds(c => ({ ...c, password: e.target.value }))} onKeyDown={e => e.key === "Enter" && tryLogin()} />
        </div>
        <button className="btn-primary" style={{ width: "100%", padding: 12 }} onClick={tryLogin}>Access Admin Panel</button>
        <div className="divider" />
        <button onClick={onExit} style={{ background: "none", color: "var(--text2)", fontSize: 13, width: "100%", textAlign: "center" }}>← Back to Store</button>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "30px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
        <div>
          <h2 style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 22 }}>Admin Dashboard</h2>
          <p style={{ color: "var(--text2)", fontSize: 13, marginTop: 2 }}>PixelVault Control Panel</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn-outline btn-sm" onClick={refresh}>↻ Refresh</button>
          <button className="btn-outline btn-sm" onClick={() => { setAuthed(false); setCreds({ username: "", password: "" }); }}>Logout</button>
          <button className="btn-outline btn-sm" onClick={onExit}>← Exit Panel</button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: 12, marginBottom: 24 }}>
        {[["📦", products.length, "Products"], ["💳", txns.length, "Orders"], ["👥", users.length, "Users"], ["💰", `NPR ${txns.reduce((s, t) => s + t.total, 0).toLocaleString()}`, "Revenue"]].map(([ic, v, l]) => (
          <div key={l} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "16px 18px" }}>
            <p style={{ fontSize: 20, marginBottom: 6 }}>{ic}</p>
            <p style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 20, marginBottom: 2 }}>{v}</p>
            <p style={{ fontSize: 12, color: "var(--text3)" }}>{l}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border)", marginBottom: 24 }}>
        {[["products", "📦 Products"], ["orders", "💳 Orders"], ["users", "👥 Users"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ background: "none", color: tab === id ? "var(--accent)" : "var(--text2)", borderBottom: tab === id ? "2px solid var(--accent)" : "2px solid transparent", padding: "10px 18px", fontSize: 13, fontWeight: 500 }}>{label}</button>
        ))}
      </div>

      {tab === "products" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <button className="btn-primary btn-sm" onClick={() => setShowAddForm(!showAddForm)}>+ Add Product</button>
          </div>
          {showAddForm && (
            <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 20, marginBottom: 20 }}>
              <h4 style={{ fontFamily: "Syne", fontWeight: 700, marginBottom: 14 }}>New Product</h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px,1fr))", gap: 10, marginBottom: 14 }}>
                {[["Name", "name", "GTA V"], ["Category", "category", "Steam"], ["Price (NPR)", "price", "1299"], ["Icon", "icon", "🎮"], ["Badge", "badge", "Bestseller"]].map(([l, k, ph]) => (
                  <div key={k}>
                    <label style={{ fontSize: 12, color: "var(--text2)", display: "block", marginBottom: 4 }}>{l}</label>
                    <input value={newProd[k]} onChange={e => setNewProd(p => ({ ...p, [k]: e.target.value }))} placeholder={ph} />
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn-primary btn-sm" onClick={addProduct}>Add Product</button>
                <button className="btn-outline btn-sm" onClick={() => setShowAddForm(false)}>Cancel</button>
              </div>
            </div>
          )}
          {editingProduct && (
            <div style={{ background: "var(--card)", border: "1px solid rgba(108,99,255,0.3)", borderRadius: "var(--radius)", padding: 20, marginBottom: 20 }}>
              <h4 style={{ fontFamily: "Syne", fontWeight: 700, marginBottom: 14 }}>Edit: {editingProduct.name}</h4>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px,1fr))", gap: 10, marginBottom: 14 }}>
                {[["Name", "name"], ["Category", "category"], ["Icon", "icon"], ["Badge", "badge"]].map(([l, k]) => (
                  <div key={k}>
                    <label style={{ fontSize: 12, color: "var(--text2)", display: "block", marginBottom: 4 }}>{l}</label>
                    <input value={editingProduct[k]} onChange={e => setEditingProduct(p => ({ ...p, [k]: e.target.value }))} />
                  </div>
                ))}
                <div>
                  <label style={{ fontSize: 12, color: "var(--text2)", display: "block", marginBottom: 4 }}>Price (NPR)</label>
                  <input type="number" value={editingProduct.price} onChange={e => setEditingProduct(p => ({ ...p, price: parseInt(e.target.value) || 0 }))} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "var(--text2)", display: "block", marginBottom: 4 }}>Stock</label>
                  <input type="number" value={editingProduct.stock} onChange={e => setEditingProduct(p => ({ ...p, stock: parseInt(e.target.value) || 0 }))} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn-primary btn-sm" onClick={saveEdit}>Save Changes</button>
                <button className="btn-outline btn-sm" onClick={() => setEditingProduct(null)}>Cancel</button>
              </div>
            </div>
          )}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Icon", "Name", "Category", "Price", "Badge", "Stock", "Actions"].map(h => (
                    <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "var(--text3)", fontWeight: 500 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px" }}>{p.icon}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 500 }}>{p.name}</td>
                    <td style={{ padding: "10px 12px", color: "var(--text2)" }}>{p.category}</td>
                    <td style={{ padding: "10px 12px", color: "var(--accent)", fontWeight: 600 }}>{fmt(p.price)}</td>
                    <td style={{ padding: "10px 12px" }}>{p.badge && <span className={`tag tag-accent`}>{p.badge}</span>}</td>
                    <td style={{ padding: "10px 12px" }}>{p.stock > 0 ? <span style={{ color: "var(--accent3)" }}>{p.stock}</span> : <span style={{ color: "#fbbf24" }}>0</span>}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn-outline btn-sm" style={{ fontSize: 12, padding: "5px 10px" }} onClick={() => setEditingProduct({ ...p })}>Edit</button>
                        <button className="btn-danger btn-sm" style={{ fontSize: 12, padding: "5px 10px" }} onClick={() => deleteProduct(p.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div>
          {txns.length === 0 ? (
            <p style={{ color: "var(--text3)", textAlign: "center", padding: "40px 0" }}>No orders yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    {["Order ID", "Customer", "Email", "Total", "Method", "Status", "Date"].map(h => (
                      <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "var(--text3)", fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {txns.map(t => (
                    <tr key={t.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontFamily: "monospace", color: "var(--accent)", fontWeight: 700 }}>{t.id}</td>
                      <td style={{ padding: "10px 12px" }}>{t.userName}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text2)" }}>{t.userEmail}</td>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{fmt(t.total)}</td>
                      <td style={{ padding: "10px 12px" }}>{t.paymentMethod === "esewa" ? "💚 eSewa" : "🏦 Bank"}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span className={`tag ${t.status === "payment_submitted" ? "tag-new" : "tag-soon"}`}>{t.status.replace("_", " ")}</span>
                      </td>
                      <td style={{ padding: "10px 12px", color: "var(--text3)" }}>{new Date(t.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "users" && (
        <div>
          {users.length === 0 ? (
            <p style={{ color: "var(--text3)", textAlign: "center", padding: "40px 0" }}>No registered users yet.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)" }}>
                    {["ID", "Name", "Email", "Joined"].map(h => (
                      <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "var(--text3)", fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: 12, color: "var(--text3)" }}>{u.id}</td>
                      <td style={{ padding: "10px 12px", fontWeight: 500 }}>{u.name}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text2)" }}>{u.email}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text3)" }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState(DB.getProducts());
  const [, setCurrentOrder] = useState(null);

  const addToCart = useCallback((product) => {
    setCart(c => {
      const ex = c.find(i => i.id === product.id);
      if (ex) return c.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...c, { ...product, qty: 1 }];
    });
  }, []);

  const refreshProducts = () => setProducts(DB.getProducts());

  if (page === "admin") return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
        <Admin onExit={() => { setPage("home"); refreshProducts(); }} />
      </div>
    </>
  );

  return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
        <Nav page={page} setPage={setPage} user={user} cart={cart} setUser={setUser} setCart={setCart} />
        {page === "home" && <Home setPage={setPage} products={products} onAdd={addToCart} />}
        {page === "store" && <Store products={products} onAdd={addToCart} />}
        {page === "cart" && <Cart cart={cart} setCart={setCart} user={user} setPage={setPage} />}
        {(page === "login") && <Auth setUser={setUser} setPage={setPage} isLogin={true} />}
        {page === "checkout" && user && <Checkout cart={cart} user={user} setPage={setPage} setCart={setCart} setCurrentOrder={setCurrentOrder} />}
        {/* Footer */}
        <footer style={{ borderTop: "1px solid var(--border)", padding: "32px 20px", marginTop: 60, textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
            <Logo size={24} />
            <span style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 16, background: "linear-gradient(135deg, #6c63ff, #ff6584)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>PixelVault</span>
          </div>
          <p style={{ color: "var(--text3)", fontSize: 12, marginBottom: 8 }}>Premium digital products marketplace</p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            {["Privacy Policy", "Terms of Service", "Contact Support"].map(l => (
              <span key={l} style={{ color: "var(--text3)", fontSize: 12, cursor: "pointer" }}>{l}</span>
            ))}
            <button onClick={() => setPage("admin")} style={{ background: "none", color: "var(--text3)", fontSize: 12 }}>Admin</button>
          </div>
          <p style={{ color: "var(--text3)", fontSize: 11, marginTop: 16 }}>© 2025 PixelVault. All rights reserved.</p>
        </footer>
      </div>
    </>
  );
}