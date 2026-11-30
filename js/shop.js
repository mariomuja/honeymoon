const cartKey = "honeymoon-cart"
const orderKey = "honeymoon-order"

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  )
}

function euro(cents) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format(cents / 100)
}

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(cartKey) || "{}")
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function writeCart(cart) {
  localStorage.setItem(cartKey, JSON.stringify(cart))
  paintCartCount()
}

function cartLines() {
  const cart = readCart()
  return menus
    .filter((menu) => Number(cart[menu.id]) > 0)
    .map((menu) => ({ menu, qty: Number(cart[menu.id]) }))
}

function cartCount() {
  return cartLines().reduce((sum, line) => sum + line.qty, 0)
}

function cartCents() {
  return cartLines().reduce((sum, line) => sum + line.qty * line.menu.cents, 0)
}

function paintCartCount() {
  const count = cartCount()
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = String(count)
    node.classList.toggle("d-none", count === 0)
  })
}

function addMenu(id, qty) {
  const amount = Math.max(1, Math.min(9, Number(qty) || 1))
  const cart = readCart()
  cart[id] = Math.min(9, (Number(cart[id]) || 0) + amount)
  writeCart(cart)
}

function setQty(id, qty) {
  const cart = readCart()
  if (qty <= 0) delete cart[id]
  else cart[id] = Math.min(9, qty)
  writeCart(cart)
}

function lineList(target) {
  const lines = cartLines()
  if (!target) return lines
  if (lines.length === 0) {
    target.innerHTML = '<p class="text-secondary mb-0">The basket is still empty. One menu is enough to start.</p>'
    return lines
  }
  target.innerHTML = lines
    .map(
      (line) => `
        <div class="d-flex justify-content-between gap-3 py-2 border-bottom">
          <div>
            <div class="fw-semibold">${line.menu.name}</div>
            <div class="small text-secondary">${line.qty} × ${euro(line.menu.cents)}</div>
          </div>
          <div class="text-nowrap fw-semibold">${euro(line.qty * line.menu.cents)}</div>
        </div>`,
    )
    .join("")
  return lines
}

function paintShop() {
  const grid = document.querySelector("#menu-grid")
  if (!grid) return
  grid.innerHTML = menus
    .map(
      (menu) => `
        <div class="col-12 col-md-6 col-xl-4">
          <article class="card menu-card h-100" style="--tint:${menu.tint}">
            <img class="menu-photo" src="images/${menu.image}" alt="${escapeHtml(menu.name)}">
            <div class="card-body d-flex flex-column">
              <h2 class="h4 menu-title">${escapeHtml(menu.name)}</h2>
              <p class="menu-joke">${escapeHtml(menu.joke)}</p>
              <ul class="list-unstyled menu-parts mb-3">
                <li><span>Food</span> ${escapeHtml(menu.food)}</li>
                <li><span>Drink</span> ${escapeHtml(menu.drink)}</li>
                <li><span>Dessert</span> ${escapeHtml(menu.dessert)}</li>
              </ul>
              <div class="mt-auto d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div class="price">${euro(menu.cents)}</div>
                <div class="d-flex align-items-center gap-2">
                  <label class="visually-hidden" for="qty-${menu.id}">Quantity ${escapeHtml(menu.name)}</label>
                  <input id="qty-${menu.id}" class="form-control qty-input" type="number" min="1" max="9" value="1" inputmode="numeric">
                  <button class="btn btn-primary" type="button" data-add="${menu.id}">Add to basket</button>
                </div>
              </div>
            </div>
          </article>
        </div>`,
    )
    .join("")
  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-add]")
    if (!button) return
    const input = document.querySelector(`#qty-${button.dataset.add}`)
    addMenu(button.dataset.add, input?.value)
    const menu = menus.find((entry) => entry.id === button.dataset.add)
    const note = document.querySelector("#drawer-note")
    if (note && menu) {
      note.textContent = `${menu.name} is in the basket.`
      note.classList.remove("d-none")
    }
    button.textContent = "Added"
    window.setTimeout(() => {
      button.textContent = "Add to basket"
    }, 1200)
    const toast = document.querySelector("#added")
    if (toast && menu && window.bootstrap?.Toast) {
      toast.querySelector(".toast-body").textContent = `${menu.name} is in the basket.`
      window.bootstrap.Toast.getOrCreateInstance(toast, { delay: 2200 }).show()
    }
    paintDrawer()
  })
}

function paintDrawer() {
  const list = document.querySelector("#drawer-lines")
  const total = document.querySelector("#drawer-total")
  if (!list) return
  lineList(list)
  if (total) total.textContent = euro(cartCents())
  const checkout = document.querySelector("#drawer-checkout")
  if (checkout) checkout.classList.toggle("disabled", cartCount() === 0)
}

function paintCheckout() {
  const list = document.querySelector("#checkout-lines")
  if (!list) return
  const lines = lineList(list)
  const total = document.querySelector("#checkout-total")
  if (total) total.textContent = euro(cartCents())
  const empty = document.querySelector("#checkout-empty")
  const form = document.querySelector("#pay-form")
  if (empty) empty.classList.toggle("d-none", lines.length > 0)
  if (form) form.classList.toggle("d-none", lines.length === 0)
  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      setQty(button.dataset.remove, 0)
      paintCheckout()
    })
  })
  if (!form || form.dataset.bound) return
  form.dataset.bound = "1"
  form.addEventListener("submit", (event) => {
    event.preventDefault()
    if (!form.checkValidity()) {
      form.classList.add("was-validated")
      return
    }
    const button = form.querySelector("[type=submit]")
    button.disabled = true
    button.textContent = "Taking payment …"
    const order = {
      number: `HM-${Math.floor(1000 + Math.random() * 9000)}`,
      lines: cartLines().map((line) => ({
        name: line.menu.name,
        qty: line.qty,
        cents: line.menu.cents,
      })),
      totalCents: cartCents(),
      name: form.elements.parentName.value.trim(),
      city: form.elements.city.value.trim(),
      paid: true,
    }
    window.setTimeout(() => {
      sessionStorage.setItem(orderKey, JSON.stringify(order))
      writeCart({})
      window.location.href = "danke.html"
    }, 900)
  })
}

function paintThanks() {
  const root = document.querySelector("#thanks")
  if (!root) return
  let order = null
  try {
    order = JSON.parse(sessionStorage.getItem(orderKey) || "null")
  } catch {
    order = null
  }
  if (!order?.number) {
    root.innerHTML = `
      <h1 class="display-6">No order yet</h1>
      <p>Choose a menu first. The receipt appears here after payment.</p>
      <a class="btn btn-primary" href="index.html">See the menus</a>`
    return
  }
  const rows = order.lines
    .map(
      (line) =>
        `<li class="d-flex justify-content-between"><span>${line.qty} × ${escapeHtml(line.name)}</span><span>${euro(line.qty * line.cents)}</span></li>`,
    )
    .join("")
  root.innerHTML = `
    <p class="eyebrow">Payment received</p>
    <h1 class="display-5">Thank you, ${escapeHtml(order.name.split(" ")[0])}.</h1>
    <p class="lead">Order <strong>${escapeHtml(order.number)}</strong> is paid. We are on the way to ${escapeHtml(order.city)}.</p>
    <ul class="list-unstyled receipt">${rows}</ul>
    <p class="fs-4 fw-semibold">Total ${euro(order.totalCents)}</p>
    <div class="d-flex flex-wrap gap-2">
      <a class="btn btn-primary" href="bewertung.html">Rate the delivery</a>
      <a class="btn btn-outline-primary" href="index.html">Another menu</a>
    </div>`
}

const thanksLine = "Thanks a lot for choosing us."
const jokes = [
  "The spoon took a bow.",
  "Five stars, almost no porridge in the hair.",
  "The dessert was finished on purpose. Historic.",
  "We say thank you. The bib agrees.",
  "The high chair wants an encore. So do we.",
  "The next bowl is already warm in our heads.",
]

function paintRating() {
  const row = document.querySelector("#stars")
  if (!row) return
  let timer = 0
  row.addEventListener("click", (event) => {
    const button = event.target.closest("[data-star]")
    if (!button) return
    const value = Number(button.dataset.star)
    row.querySelectorAll("[data-star]").forEach((star) => {
      const on = Number(star.dataset.star) <= value
      star.classList.toggle("is-on", on)
      star.setAttribute("aria-pressed", on ? "true" : "false")
    })
    const box = document.querySelector("#rating-note")
    const extra = document.querySelector("#rating-joke")
    box.textContent = thanksLine
    box.classList.remove("d-none")
    extra.classList.remove("d-none")
    let index = 0
    extra.textContent = jokes[0]
    window.clearInterval(timer)
    timer = window.setInterval(() => {
      index = (index + 1) % jokes.length
      extra.textContent = jokes[index]
    }, 2600)
  })
}

document.addEventListener("DOMContentLoaded", () => {
  paintCartCount()
  paintShop()
  paintDrawer()
  paintCheckout()
  paintThanks()
  paintRating()
})
