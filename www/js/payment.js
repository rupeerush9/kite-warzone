/* Kite Warzone - Secure Direct UPI Micro-Payment Engine */
(function() {
  // 👇👇👇 बस यहाँ नीचे अपनी Razorpay वाली Key पेस्ट करना है 👇👇👇
  const RAZORPAY_KEY_ID = "rzp_test_UJ5xeJMXQ7dxUQ"; 
  // ☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️☝️

  const WARZONE_PAY = {
    buyItemDirect: function(type, id, price, name) {
      // 1. ₹20 Hard Limit Check (Security)
      if (price > 20) {
        alert("Security Alert: Maximum item price is ₹20 only!");
        return;
      }

      // 2. Check if Razorpay SDK loaded
      if (typeof Razorpay === 'undefined') {
        alert("Payment Gateway load ho raha hai... Kripya internet check karein!");
        return;
      }

      // 3. Razorpay Options (UPI Intent: GPay, PhonePe, Paytm)
      const options = {
        key: RAZORPAY_KEY_ID,
        amount: price * 100, // Paise me convert (₹3 = 300, ₹20 = 2000)
        currency: "INR",
        name: "Kite Warzone",
        description: "Unlock " + name,
        image: "https://cdn-icons-png.flaticon.com/512/3209/3209990.png",
        prefill: {
          name: "Kite Fighter",
          contact: "9999999999"
        },
        theme: {
          color: "#ea580c" // Warzone Saffron Theme
        },
        modal: {
          ondismiss: function() {
            console.log("Payment cancel kiya gaya.");
          }
        },
        // 4. Jab Payment Successfully ho jaye:
        handler: function(response) {
          console.log("Payment Success! Txn ID:", response.razorpay_payment_id);

          // Item ko permanently unlock aur equip karo
          if (window.GameData && typeof window.GameData.unlockItemPermanently === 'function') {
            window.GameData.unlockItemPermanently(type, id);
          }

          // Dukan ko turant refresh karo taaki "EQUIPPED" dikhe
          if (window.ShopUI && typeof window.ShopUI.render === 'function') {
            window.ShopUI.render();
          }

          // Sound play
          if (window.WARZONE_AUDIO && typeof window.WARZONE_AUDIO.playWhoosh === 'function') {
            window.WARZONE_AUDIO.playWhoosh();
          }

          alert("🎉 BADHAI HO!\n\n" + name + " Unlock ho chuki hai aur aapke haath me lag gayi hai!\n\nTxn ID: " + (response.razorpay_payment_id ? response.razorpay_payment_id.substr(0, 12) : 'SUCCESS'));
        }
      };

      try {
        const rzp = new Razorpay(options);
        rzp.open();
      } catch (err) {
        console.error("Payment Error:", err);
        alert("Payment shuru karne me dikkat aayi. Kripya dobara koshish karein!");
      }
    }
  };

  window.WARZONE_PAY = WARZONE_PAY;
})();
