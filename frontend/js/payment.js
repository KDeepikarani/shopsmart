// Razorpay Checkout. The amount is calculated on the SERVER; the payment is verified on the SERVER.
function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve; s.onerror = () => reject(new Error('Could not load Razorpay. Please check your internet connection.'));
    document.head.appendChild(s);
  });
}
// Resolves with {orderId} after the server has verified the payment and created the order.
async function startRazorpayPayment(payload) {
  const o = await api.post('/payments/create-order', payload);   // server creates the Razorpay order (and throws if keys are missing)
  await loadRazorpayScript();
  return new Promise((resolve, reject) => {
    let finished = false;
    const rzp = new Razorpay({
      key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.razorpayOrderId, name: 'ShopSmart', description: 'Order payment',
      prefill: o.prefill, theme: { color: '#2874F0' },
      handler: async (resp) => {
        finished = true;
        try { resolve(await api.post('/payments/verify', resp)); } catch (e) { reject(e); }
      },
      modal: { ondismiss: () => {
        if (finished) return;
        api.post('/payments/failed', { razorpay_order_id: o.razorpayOrderId, reason: 'Checkout closed by customer' }).catch(() => {});
        reject(Object.assign(new Error('Payment cancelled. You have not been charged.'), { cancelled: true }));
      } }
    });
    rzp.on('payment.failed', (r) => {
      api.post('/payments/failed', { razorpay_order_id: o.razorpayOrderId, reason: r.error && r.error.description }).catch(() => {});
      toast((r.error && r.error.description) || 'Payment failed. You can try again.', 'error');
    });
    rzp.open();
  });
}
