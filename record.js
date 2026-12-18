import "@fontsource-variable/archivo";
import "@fontsource-variable/dm-sans";
import "./press.css";
import { isAddress } from "viem";
import {
  $,
  me,
  setup,
  send,
  read,
  safe,
  status,
  connect,
  switchNetwork,
  disconnect,
  receipts,
  sample,
  short,
  esc,
} from "./ledger.js";
let record = sample.record,
  ready = false,
  flag = 0,
  serial = 0,
  view = "";
const money = (n) => "$" + (n / 100).toFixed(2);
const names = {
  DELIVERED: "Awaiting review",
  DISPUTED: "Review requested",
  CREDIT: "Credit issued",
  UPHELD: "Invoice upheld",
};
const pad = (n) => String(n).padStart(2, "0");
const signer = () =>
  !me.address
    ? "Connect Wallet"
    : me.network !== 61999
      ? "Switch network"
      : short(me.address);
const url = () => location.href.split("#")[0] + "#" + record.key;
$("wave").innerHTML = Array.from(
  { length: 24 },
  (_, i) =>
    `<path d="M-5 ${90 + i * 4} C60 ${130 + i * 10},90 ${-160 + i * 13},155 ${80 + i * 4} S235 ${168 - i * 10},320 ${10 + i * 7}" stroke="#131315" stroke-width="3.4" fill="none"/>`,
).join("");
function modal(title, content, mode = "") {
  view = mode;
  $("inside").innerHTML = `<h2>${title}</h2>${content}`;
  if (!$("modal").open) $("modal").showModal();
}
function profile() {
  modal(
    "Signing key",
    `<p>${esc(me.mode)} · ${me.address}</p>${me.network === 61999 ? "Stable Studionet · 61999 · " + me.balance + " GEN" : "Network " + me.network + "<button id=network>Switch to Stable Studionet</button>"}<p>${role()}</p><button id=off>Disconnect</button>`,
    "profile",
  );
  if ($("network")) $("network").onclick = safe(switchNetwork);
  $("off").onclick = () => {
    $("modal").close();
    disconnect();
  };
}
function role() {
  return me.address === record.owner
    ? "Supplier"
    : me.address === record.client
      ? "Named client"
      : me.address
        ? "Independent reviewer"
        : "Visitor";
}
$("wallet").onclick = safe(() => (me.address ? profile() : connect()));
function render() {
  const r = record,
    final = !!r.reference,
    canFlag =
      me.address === r.client && r.state === "DELIVERED" && ready && !me.busy;
  $("wallet").textContent = signer();
  $("number").textContent = "LC / " + r.key.split("/")[1];
  $("state").textContent = r.state;
  $("state").className = r.state === "CREDIT" ? "alert" : "";
  $("heading").textContent = names[r.state];
  $("album").textContent = r.reference?.title || "Apple US · " + r.album;
  $("artist").textContent =
    (r.reference?.artist || "Pending reference") + " / Disc 1";
  $("discId").textContent = "US–" + r.album;
  $("tracks").innerHTML = r.titles
    .map((t, i) => {
      const bad = r.defects?.includes(i + 1),
        picked = flag === i + 1 || r.position === i + 1;
      return `<${canFlag ? "button" : "div"} class="track ${picked ? "pick" : ""}"><i>${pad(i + 1)}</i><span class="${bad ? "bad" : ""}">${bad ? "<del>" + esc(t) + "</del><small>Replace with " + esc(r.reference.tracks[i].name) + "</small>" : esc(t)}${picked ? "<small>Disputed position</small>" : ""}</span><strong>${bad ? "−" + money(r.rate) : final ? "Match" : canFlag ? "Flag" : money(r.rate)}</strong></${canFlag ? "button" : "div"}>`;
    })
    .join("");
  if (canFlag)
    Array.from($("tracks").children).forEach(
      (b, i) =>
        (b.onclick = () => {
          flag = i + 1;
          render();
        }),
    );
  $("bill").innerHTML =
    `<div class=sum>${r.titles.length} titles × ${money(r.rate)} <b>${money(r.gross)}</b></div>${final ? `<div class="sum bad">Service credit <b>−${money(r.credit)}</b></div><div class="sum total">Net due <span>${money(r.payable)}</span></div>` : ""}`;
  const prompt = final
    ? r.credit
      ? "Correct the highlighted titles. The client receives a full line credit for each mismatch."
      : "All titles matched. The full invoice stands."
    : r.state === "DISPUTED"
      ? "Anyone can request an independent review of all lines."
      : canFlag
        ? "Select one disputed track above. The entire invoice will be checked."
        : "Only " + short(r.client) + " can flag a track and open review.";
  $("actions").innerHTML =
    `<p>${prompt}</p>${final ? "" : `<button id=act class=cta ${!ready || me.busy || (me.address && me.network === 61999 && r.state === "DELIVERED" && (!flag || !canFlag)) ? "disabled" : ""}>${me.busy ? "Processing…" : !me.address || me.network !== 61999 ? signer() : r.state === "DISPUTED" ? "Resolve with GenLayer" : flag ? "Dispute track " + pad(flag) : "Awaiting client selection"}</button>`}`;
  if ($("act"))
    $("act").onclick = safe(() =>
      r.state === "DISPUTED"
        ? send("Resolve invoice " + r.album, "resolve", [r.key], r.key)
        : send(
            "Review all lines from track " + flag,
            "challenge",
            [r.key, flag],
            r.key,
          ),
    );
  $("save").hidden = !final;
  if ($("modal").open && view === "profile" && me.address) profile();
  if ($("file")) {
    $("file").textContent =
      me.address && me.network === 61999
        ? "Sign delivery · " + short(me.address)
        : signer();
    $("file").disabled = me.busy;
  }
}
async function load(key = location.hash.slice(1) || record.key) {
  const id = ++serial;
  ready = false;
  $("sync").textContent = "Reading latest-final…";
  render();
  try {
    const r = await read("inspect_record", key);
    if (id !== serial)
      throw Error("A newer case is open. Recheck the receipt.");
    record = r;
    flag = 0;
    ready = true;
    history.replaceState(null, "", "#" + key);
    $("sync").textContent = "● LATEST-FINAL";
    render();
  } catch (e) {
    if (id === serial) $("sync").textContent = "Previous record · offline";
    throw e;
  }
}
$("new").onclick = () => {
  modal(
    "File delivery",
    `<p>Invoice the first 2–8 song titles on disc one, in order. All fields become public. No money is transferred.</p><form id=delivery>
 <label>Client address<input id=client placeholder="0x…" required></label>
 <label>Apple US album ID<input id=albumId inputmode=numeric pattern="[1-9][0-9]{0,11}" placeholder="1440833098" required></label>
 <label>Fee per title · USD<input id=rate type=number min=".01" max=1000 step=".01" value="12.50" required></label>
 <label>Ordered titles · one per line<textarea id=lines required placeholder="First song&#10;Second song"></textarea></label>
 <div class=error id=warn></div><button class=cta id=file></button></form>`,
    "delivery",
  );
  $("delivery").onsubmit = safe(async (e) => {
    e.preventDefault();
    if (!me.address) return connect();
    if (me.network !== 61999) return switchNetwork();
    const client = $("client").value.trim().toLowerCase(),
      album = $("albumId").value.trim(),
      titles = $("lines")
        .value.trim()
        .split("\n")
        .map((t) => t.trim()),
      rate = Math.round(Number($("rate").value) * 100);
    if (!isAddress(client) || client === me.address || /^0x0+$/.test(client))
      return ($("warn").textContent =
        "Enter a different, valid client address.");
    if (
      titles.length < 2 ||
      titles.length > 8 ||
      titles.some((t) => !t || t.length > 140)
    )
      return ($("warn").textContent =
        "Enter 2–8 nonempty titles (up to 140 characters each).");
    const n = crypto.getRandomValues(new Uint32Array(1))[0];
    $("modal").close();
    await send(
      "Deliver " +
        titles.length +
        " tracks · " +
        money(rate * titles.length) +
        " to " +
        client,
      "deliver",
      [n, client, album, titles.join("\n"), rate],
      me.address + "/" + n,
    );
  });
  render();
};
$("proof").onclick = () => {
  const r = record;
  modal(
    "Case evidence",
    `<p>Viewing as ${role()}</p><b>Supplier</b><p>${r.owner}</p><b>Client</b><p>${r.client}</p>${r.reference ? `<p>Resolved by ${r.resolver}</p><a href="${esc(r.source)}" target="_blank" rel="noopener">Apple US reference</a>${r.reference.tracks.map((t, i) => `<p>${pad(i + 1)} · ${esc(t.name)} · #${t.id}</p>`).join("")}` : ""}<p>${receipts(r.key)}</p>Contract · ${sample.address}`,
  );
};
$("about").onclick = () =>
  modal(
    "Rules of review",
    "Only the named client may raise a dispute. Validators independently look up the same US edition and compare ordered IDs and titles. Letter case and spacing are ignored. Punctuation and order matter. A missing reference leaves the dispute pending. The record settles the service-fee calculation only. Payment is external.",
  );
async function archive(skip = 0) {
  modal("Case files", "<div id=list>Loading records…</div>");
  const el = $("list");
  try {
    const rows = await read("recent", skip);
    el.innerHTML =
      rows
        .map(
          (r) =>
            `<button>${esc(r.reference?.title || "US #" + r.album)} · ${names[r.state]}<br>${short(r.owner)} / ${r.titles.length} lines / ${money(r.gross)}</button>`,
        )
        .join("") || "No cases yet.";
    Array.from(el.children).forEach(
      (b, i) =>
        (b.onclick = safe(() => {
          $("modal").close();
          return load(rows[i].key);
        })),
    );
    for (const [t, s] of [
      ["Newer", skip - 8],
      ["Older", skip + 8],
    ])
      if (s >= 0 && (s < skip || rows.length === 8)) {
        const b = document.createElement("button");
        b.textContent = t;
        b.onclick = () => archive(s);
        el.append(b);
      }
  } catch {
    el.textContent = "Case files unavailable. Reopen to retry.";
  }
}
$("archive").onclick = () => archive();
$("spin").onclick = () => {
  const paused = getComputedStyle($("disc")).animationPlayState === "paused";
  $("disc").style.animationPlayState = paused ? "running" : "paused";
  $("spin").textContent = paused ? "Ⅱ" : "▷";
};
$("share").onclick = safe(async () => {
  await navigator.clipboard.writeText(url());
  status("Case link copied.");
});
$("save").onclick = () => {
  const a = document.createElement("a");
  a.download = "linerclaim-" + record.album + ".json";
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { contract: sample.address, chain: 61999, record },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
setup(render, load);
safe(load)();
window.onhashchange = () => safe(load)();
