/**
 * share.js
 * Share or copy the shopping list. Tries, in order:
 *   1. the native share sheet (phones)
 *   2. the Clipboard API
 *   3. a hidden <textarea> + execCommand("copy")
 *   4. showing the text so the person can copy it by hand
 */
(function (Pabili) {
  "use strict";

  const { state } = Pabili.State;
  const { countPieces } = Pabili.Basket;
  const { shoppingListText } = Pabili.Format;
  const { byId, showStatus, showManualCopy } = Pabili.Dom;

  const EMPTY_MESSAGE = "Your list is empty. Add some items first.";

  async function writeToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      /* fall through to the textarea method */
    }

    try {
      const box = document.createElement("textarea");
      box.value = text;
      box.setAttribute("readonly", "");
      box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      const sheet = byId("sheet");
      (sheet.open ? sheet : document.body).appendChild(box);
      box.focus();
      box.select();
      box.setSelectionRange(0, text.length);
      const copied = document.execCommand("copy");
      box.remove();
      return copied;
    } catch (_) {
      return false;
    }
  }

  async function copyWithFeedback(text, successMessage) {
    if (await writeToClipboard(text)) {
      showStatus(successMessage || "Copied! Paste it into Messenger or Notes.", true);
    } else {
      showManualCopy(text);
    }
  }

  function copyList() {
    if (!countPieces(state)) {
      showStatus(EMPTY_MESSAGE, false);
      return;
    }
    copyWithFeedback(shoppingListText(state));
  }

  async function shareList() {
    if (!countPieces(state)) {
      showStatus(EMPTY_MESSAGE, false);
      return;
    }
    const text = shoppingListText(state);

    if (navigator.share) {
      try {
        await navigator.share({ title: "My Pabili list", text });
        showStatus("Shared!", true);
        return;
      } catch (error) {
        if (error.name === "AbortError") return; // person closed the share sheet
      }
    }
    await copyWithFeedback(text, "Sharing isn't available here, so your list was copied instead.");
  }

  Pabili.Share = { copyList, shareList };
})((window.Pabili = window.Pabili || {}));
