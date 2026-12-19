// Tiny helper for TEMPORARY, non-important UI hints (e.g. the "Buy Now" product while moving to checkout).
// Users, carts, wishlists, orders and payments are NEVER stored here - they live in MongoDB.
const Store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem('ss_' + k)); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem('ss_' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  del(k) { try { sessionStorage.removeItem('ss_' + k); } catch (e) { /* ignore */ } }
};
