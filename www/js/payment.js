/* Kite Warzone - Secure Direct UPI Micro-Payment Engine */
(function() {
  const RAZORPAY_KEY_ID = "rzp_test_UJ5xeJMXQ7dxUQ"; // Aapki Live Key

  const WARZONE_PAY = {
    buyItemDirect: function(type, id, price, name) {
      if (price > 20) {
        alert("Security Alert: Maximum item price is ₹20 only!");
        return;
      }

      // ⚠️ साफ़ चेतावनी: पेमेंट से पहले प्लेयर की सहमति लेना
      const userAgreed = confirm(
        `⚠️ जरूरी सूचना / DISCLAIMER:\n\n` +
        `क्या आप सच में ₹${price} देकर "${name}" अनलॉक करना चाहते हैं?\n\n` +
        `• पैसे डालना पूरी तरह आपकी अपनी जिम्मेदारी है।\n` +
        `• पेमेंट होने के बाद कोई REFUND नहीं मिलेगा।\n` +
        `• डालना हो तो OK दबाएं, वरना CANCEL कर दें।`
      );

      // अगर प्लेयर Cancel दबाए तो पेमेंट रोक दो
      if (!userAgreed) {
        console.log("Player cancelled payment after disclaimer.");
        return;
      }

      if (typeof Razorpay === 'undefined') {
        alert("Payment Gateway load ho raha hai... Kripya internet check karein!");
        return;
      }

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: price * 100,
        currency: "INR",
        name: "Kite Warzone",
        description: "Unlock " + name,
        image: "https://cdn-icons-png.flaticon.com/512/3209/3209990.png",
        prefill: {
          name: "Kite Fighter",
          contact: "9999999999"
        },
        theme: {
          color: "#ea580c"
        },
        handler: function(response) {
          if (window.GameData && typeof window.GameData.unlockItemPermanently === 'function') {
            window.GameData.unlockItemPermanently(type, id);
          }
          if (window.ShopUI && typeof window.ShopUI.render === 'function') {
            window.ShopUI.render();
          }
          alert("🎉 " + name + " Unlocked Ho Gayi!");
        }
      };

      try {
        new Razorpay(options).open();
      } catch (err) {
        alert("Payment error: Internet connection check karein!");
      }
    }
  };

  window.WARZONE_PAY = WARZONE_PAY;
})();
