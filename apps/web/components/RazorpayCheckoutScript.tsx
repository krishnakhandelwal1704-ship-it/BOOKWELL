"use client";

import Script from "next/script";

export function RazorpayCheckoutScript() {
  return (
    <Script
      src="https://checkout.razorpay.com/v1/checkout.js"
      strategy="afterInteractive"
    />
  );
}
