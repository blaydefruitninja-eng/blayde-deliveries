import React, { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { Package, DollarSign, CheckCircle, Loader2, MapPin, Clock } from "lucide-react";

// --- STYLES ---
// Embedded inline styles to match the Neon/Ninja vibe of the project
const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Bangers&family=Inter:wght@400;600;800&display=swap');`;

export default function App() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  // --- 1. Fetch orders from Supabase ---
  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("public_orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error) {
      setOrders(data || []);
    } else {
      console.error("Error fetching orders:", error);
    }
    setLoading(false);
  };

  // --- 2. Mark an order as delivered ---
  const markAsDelivered = async (orderId, email, name) => {
    if (!orderId) return;
    setProcessingId(orderId);

    try {
      // Step A: Generate Stripe Tip Link from our OVH backend
      const tipRes = await fetch(`/api/create-tip-link?orderId=${orderId}`);
      const tipData = await tipRes.json();

      if (!tipData.link) {
        alert("Failed to generate tip link.");
        setProcessingId(null);
        return;
      }

      // Step B: Update Supabase with the link and tip status
      await supabase
        .from("public_orders")
        .update({
          tip_status: "pending",
          stripe_payment_link: tipData.link,
        })
        .eq("id", orderId);

      // Step C: Send the automated email via our OVH backend
      if (email) {
        await fetch(`/api/send-tip-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            toEmail: email,
            customerName: name,
            tipLink: tipData.link,
          }),
        });
      }

      // Step D: Refresh the dashboard
      await fetchOrders();
      alert("✅ Delivered! Tip email sent to customer.");
    } catch (error) {
      console.error("Error processing delivery:", error);
      alert("❌ Error processing delivery. Check the console.");
    } finally {
      setProcessingId(null);
    }
  };

  // --- HELPER FUNCTIONS ---
  const fmt$ = (n) =>
    `$${(Math.round((n + Number.EPSILON) * 100) / 100).toLocaleString(
      undefined,
      { minimumFractionDigits: 2, maximumFractionDigits: 2 }
    )}`;

  const totalRevenue = orders.reduce((s, o) => s + (o.payment_status === "paid" ? Number(o.total_price) : 0), 0);

  return (
    <div style={{ fontFamily: "Inter", background: "#0D0D0D", minHeight: "100vh", color: "#FFFFFF" }}>
      <style>{`
        ${FONT_IMPORT}
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 0px; }
      `}</style>

      {/* HEADER */}
      <div style={{ padding: "16px 20px", borderBottom: "4px solid #FABF00", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <h1 style={{ fontFamily: "Bangers", fontSize: 28, color: "#FABF00", margin: 0, letterSpacing: 1 }}>BLAYDE ADMIN</h1>
        <span style={{ fontSize: 12, color: "#888", fontFamily: "monospace" }}>{orders.length} orders</span>
      </div>

      {/* DASHBOARD STATS */}
      <div style={{ padding: "16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, maxWidth: 800, margin: "0 auto" }}>
        <div style={{ background: "#1A1A1A", border: "2px solid #D92B3A", borderRadius: 8, padding: 12, textAlign: "center" }}>
          <div style={{ fontFamily: "Bangers", fontSize: 24, color: "#D92B3A" }}>{orders.filter(o => o.payment_status === 'paid').length}</div>
          <div style={{ fontSize: 12, color: "#AAA", textTransform: "uppercase" }}>Paid Orders</div>
        </div>
        <div style={{ background: "#1A1A1A", border: "2px solid #4CAF50", borderRadius: 8, padding: 12, textAlign: "center" }}>
          <div style={{ fontFamily: "Bangers", fontSize: 24, color: "#4CAF50" }}>{fmt$(totalRevenue)}</div>
          <div style={{ fontSize: 12, color: "#AAA", textTransform: "uppercase" }}>Total Revenue</div>
        </div>
      </div>

      {/* ORDER QUEUE */}
      <div style={{ padding: "0 16px 100px", maxWidth: 800, margin: "0 auto" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#FABF00", fontFamily: "Bangers", fontSize: 20 }}>
            <Loader2 className="spin" size={28} style={{ marginRight: 8 }} /> LOADING ORDERS...
          </div>
        ) : orders.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "#888", fontFamily: "Inter" }}>No orders yet. Keep the flyers up!</div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              style={{
                background: "#1A1A1A",
                border: "2px solid #333",
                borderRadius: 8,
                marginBottom: 12,
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontFamily: "Bangers", fontSize: 20, color: "#FFFFFF" }}>{order.customer_name}</div>
                  <div style={{ fontSize: 12, color: "#888" }}>
                    {order.phone} • {order.email}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 18, fontWeight: "bold", color: "#FABF00" }}>{fmt$(order.total_price)}</span>
                  <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 20, border: "1px solid", color: order.payment_status === "paid" ? "#4CAF50" : "#D92B3A", borderColor: order.payment_status === "paid" ? "#4CAF50" : "#D92B3A" }}>
                    {order.payment_status}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "#AAA", flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  <span><Package size={14} /> {order.items}</span>
                  <span><MapPin size={14} /> {order.delivery_location || "Truck Stop"}</span>
                </div>
                <span style={{ fontSize: 11, color: "#666" }}><Clock size={12} /> {new Date(order.created_at).toLocaleTimeString()}</span>
              </div>

              {order.tip_status === "paid" && (
                <div style={{ fontSize: 12, color: "#4CAF50", fontWeight: 600 }}>✅ Tip of {fmt$(order.tip_amount)} received!</div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button
                  onClick={() => markAsDelivered(order.id, order.email, order.customer_name)}
                  disabled={processingId === order.id || order.tip_status === "paid"}
                  style={{
                    background: processingId === order.id ? "#555" : order.tip_status === "paid" ? "#1B5E20" : "#4CAF50",
                    color: "#FFF",
                    border: "2px solid #1A1111",
                    borderRadius: 30,
                    padding: "6px 16px",
                    fontFamily: "Bangers",
                    fontSize: 16,
                    cursor: processingId === order.id ? "wait" : "pointer",
                    opacity: processingId === order.id || order.tip_status === "paid" ? 0.6 : 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {processingId === order.id ? <Loader2 className="spin" size={16} /> : <CheckCircle size={16} />}
                  {order.tip_status === "paid" ? "TIPPED" : "DELIVERED"}
                </button>
                
                {/* Just a safety check to delete if needed */}
                <button
                  onClick={() => {
                    if (window.confirm("Delete this order?")) {
                      supabase.from("public_orders").delete().eq("id", order.id).then(() => fetchOrders());
                    }
                  }}
                  style={{ background: "transparent", border: "none", color: "#666", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}