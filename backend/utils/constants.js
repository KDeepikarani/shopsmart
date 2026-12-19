module.exports = {
  ORDER_STATUSES: ['Pending','Confirmed','Processing','Packed','Shipped','Out for Delivery','Delivered','Cancelled','Return Requested','Returned','Refunded'],
  FLOW: ['Pending','Confirmed','Processing','Packed','Shipped','Out for Delivery','Delivered'],
  CUSTOMER_CANCEL: ['Pending','Confirmed','Processing','Packed'],
  ADMIN_CANCEL: ['Pending','Confirmed','Processing','Packed','Shipped'],
  PAYMENT_STATUSES: ['Pending','Successful','Failed','Refunded'],
  MAX_QTY_PER_ITEM: 10,
  MOBILE_RE: /^[6-9]\d{9}$/,
  PINCODE_RE: /^[1-9]\d{5}$/,
  PASSWORD_RE: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/,
  STATES: ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry']
};
