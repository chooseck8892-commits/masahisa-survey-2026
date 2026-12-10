const status = document.querySelector("#status-text");
const invite = new URLSearchParams(location.hash.slice(1)).get("invite");

async function unlock() {
  if (!invite || !/^[A-Za-z0-9_-]{43}$/.test(invite)) {
    status.textContent = "請使用正久提供的完整邀請連結。";
    return;
  }
  let bundle;
  try {
    const encoded = invite.replace(/-/g, "+").replace(/_/g, "/");
    const rawKey = Uint8Array.from(atob(encoded + "="), character => character.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
    const response = await fetch("./customer-form.bin");
    if (!response.ok) throw new Error("bundle unavailable");
    const bytes = new Uint8Array(await response.arrayBuffer());
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
    bundle = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain));
  } catch (_) {
    status.textContent = "無法開啟問卷。請確認連結完整，或向正久索取最新連結。";
    return;
  }

  const style = document.createElement("style");
  style.textContent = bundle.styles;
  document.head.append(style);
  document.title = bundle.title;
  document.body.innerHTML = bundle.body;
  const script = document.createElement("script");
  const scriptUrl = URL.createObjectURL(new Blob([bundle.script], { type: "text/javascript" }));
  script.type = "module";
  script.src = scriptUrl;
  script.addEventListener("load", () => URL.revokeObjectURL(scriptUrl), { once: true });
  document.head.append(script);
}

unlock();
