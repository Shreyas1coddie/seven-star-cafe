// Seven Star Cafe order API. Needs: D1 binding DB, secret ADMIN_KEY.
const SITE = "https://seven-star-cafe.pages.dev";
const TABLES = 10;
const STATUSES = ["Pending", "In Progress", "Completed"];
// Prices are checked here so a customer cannot change them in the browser.
// Update this list whenever the menu changes.
const PRICES = {"Fries|French Fries": 70, "Fries|Spicy Fries": 80, "Fries|Peri Peri": 90, "Fries|Barbeque & Cheese": 120, "Fries|Cheese Overload": 130, "Fries|Veg Exotica": 120, "Fries|Tandoori Cheese Fries": 130, "Sizzlers|Chinese Sizzler": 350, "Sizzlers|Oriental Sizzler": 350, "Sizzlers|Veg Stick Sizzler": 380, "Pasta|Alfredo White Sauce": 140, "Pasta|Arrabita Red Sauce": 150, "Pasta|Pink Sauce Pasta": 180, "Pasta|Mamarita Mixed": 180, "Hot Dog|Classic Veg Cheese": 70, "Hot Dog|Paneer Chilly": 70, "Hot Dog|Veg Cheese Hot Dog": 70, "Hot Dog|Paneer Cheese": 80, "Hot Dog|Paneer Tikka": 80, "Hot Dog|Veg Manchurian": 90, "Chinese|Chily Chana": 100, "Chinese|Veg Hakka Noodles": 100, "Chinese|Manchurian": 100, "Chinese|Schezwan Noodles": 130, "Chinese|Cocktail Noodles": 150, "Chinese|Chilly Paneer": 160, "Chinese|Veg Paneer Noodles": 160, "Chinese|Chilli Baby Corn": 160, "Chinese|Veg Lollipop": 180, "Chinese|Chilli Chana Manchurian Chilli Paneer Cocktail": 220, "Rice|Veg Fried Rice": 100, "Rice|Schezwan Rice": 130, "Rice|Cocktail Rice": 150, "Rice|Paneer Fried Rice": 160, "Rice|Triple Schezwan Rice": 160, "Thick Shakes|Lichi": 80, "Thick Shakes|Kiwi Kiss": 80, "Thick Shakes|Mixfruit": 90, "Thick Shakes|Crunchy Butterscotch": 90, "Thick Shakes|Pineapple": 90, "Thick Shakes|Mango Blast": 100, "Thick Shakes|Black Forest": 100, "Thick Shakes|Triple Choco Chips": 100, "Thick Shakes|Strawberry": 100, "Thick Shakes|Rose Gulkand": 100, "Thick Shakes|Anjeer Shake": 110, "Thick Shakes|Oreo Crunch": 110, "Thick Shakes|Rasmalai": 120, "Thick Shakes|Killer Kitkat": 120, "Thick Shakes|Pistachio": 120, "Best Choices (Thick Shakes)|Dairy Milk": 130, "Best Choices (Thick Shakes)|Badam Shake": 130, "Best Choices (Thick Shakes)|Dry Fruits": 140, "Best Choices (Thick Shakes)|Seasonal Alphonso Mango Special": 140, "Best Choices (Thick Shakes)|Mango Kaju Shake": 140, "Best Choices (Thick Shakes)|Chocolate Overload": 150, "Best Choices (Thick Shakes)|Khajur Kaju": 150, "Best Choices (Thick Shakes)|Cad-B Shake": 170, "Best Choices (Thick Shakes)|Nutella Shake": 170, "Best Choices (Thick Shakes)|Delight Brownie": 180, "Best Choices (Thick Shakes)|Belgium Shake": 180, "Best Choices (Thick Shakes)|Freaky Ferrero Rocher": 180, "Dessert Menu|Double Chocolate Mousse Cup": 60, "Dessert Menu|Choco Lava": 70, "Dessert Menu|Choco Chips Brownie": 80, "Dessert Menu|Hot Chocolate Brownie with Icecream": 120, "Dessert Menu|Special Ice Cream": 150, "Dessert Menu|Chocolate Magic Ball": 160, "Dessert Menu|Sizzling Brownie": 190, "Dessert Menu|Pineapple Pastry": 60, "Dessert Menu|Chocochips Pastry": 60, "Dessert Menu|Butterscotch Pastry": 60, "Dessert Menu|Rasmalai Pastry": 70, "Dessert Menu|Nutella Pastry": 90, "Dessert Menu|Mixfruit Dry Fruit Pastry": 90, "Dessert Menu|Double Chocolate Mousse Pastry": 100, "Dessert Menu|Devil Chocolate Pastry": 110, "Dessert Menu|Blueberry Cheese Pastry": 140, "Dessert Menu|Hot Chocolate Pastry": 140, "Pizza|Margherita": 120, "Pizza|Tomato & Cheese": 140, "Pizza|Cheese & Corn": 150, "Pizza|Spicy Mexican": 160, "Pizza|Chocolate Pizza": 170, "Pizza|Peppy Paneer": 180, "Pizza|Ultimate Veggies": 180, "Pizza|Paneer Tikka": 190, "Pizza|Spicy Schezwan": 200, "Pizza|Mushroom Pizza": 200, "Pizza|Double Cheese": 210, "Pizza|Hawaiian Pizza": 220, "Pizza|Barbeque Pizza": 220, "Pizza|Paneer Cheese Corn": 220, "Pizza|Supreme Veg": 220, "Pizza|Hot Spicy Chinese": 230, "Pizza|Paneer Tikka with Double Cheese": 250, "Pizza|Chilly Paneer": 260, "Pizza|Triple Cheese": 300};

const headers = {
  "Access-Control-Allow-Origin": SITE,
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Max-Age": "7200",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};
const reply = (data, status = 200) => Response.json(data, { status, headers });

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const method = request.method;
    if (method === "OPTIONS") return new Response(null, { headers });
    try {
      if (method === "POST" && pathname === "/orders") return await createOrder(request, env);
      if (method === "POST" && pathname === "/calls") return await callWaiter(request, env);

      // Everything below is for staff only
      if (!env.ADMIN_KEY || request.headers.get("Authorization") !== "Bearer " + env.ADMIN_KEY)
        return reply({ error: "Wrong admin key" }, 401);
      if (method === "GET" && pathname === "/orders") return await listOrders(env);
      if (method === "PATCH" && pathname.startsWith("/orders/"))
        return await updateStatus(request, env, decodeURIComponent(pathname.slice(8)));
      if (method === "GET" && pathname === "/calls") {
        const { results } = await env.DB.prepare('SELECT table_no AS "table", created_at AS createdAt FROM waiter_calls ORDER BY created_at').all();
        return reply(results);
      }
      if (method === "DELETE" && pathname.startsWith("/calls/")) {
        await env.DB.prepare("DELETE FROM waiter_calls WHERE table_no = ?").bind(Number(pathname.slice(7))).run();
        return reply({ ok: true });
      }
      return reply({ error: "Not found" }, 404);
    } catch (err) {
      console.error(err);
      return reply({ error: "Server error" }, 500);
    }
  },
};

async function createOrder(request, env) {
  const body = await request.json().catch(() => null);
  const table = body?.table;
  if (!Number.isInteger(table) || table < 1 || table > TABLES) return reply({ error: "Invalid table" }, 400);
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 50)
    return reply({ error: "Order is empty or too large" }, 400);

  const items = [];
  for (const line of body.items) {
    const price = PRICES[line?.category + "|" + line?.name];
    if (!price || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 20)
      return reply({ error: "Invalid item" }, 400);
    items.push({ category: line.category, name: line.name, qty: line.qty, price });
  }
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const note = String(body.note ?? "").trim().slice(0, 200);

  // If the phone retries after losing the reply, do not save the same order twice
  const ref = String(body.ref ?? "").slice(0, 64);
  if (ref) {
    const old = await env.DB.prepare("SELECT number FROM order_refs WHERE ref = ?").bind(ref).first();
    if (old) return reply({ number: old.number }, 201);
  }

  // A new "business day" starts at 8:00 AM India time (02:30 UTC), so numbering restarts then
  const now = Date.now();
  const day = new Date(now - 2.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  // One statement picks the next number and saves, so two orders cannot get the same one
  const row = await env.DB.prepare(
    "INSERT INTO cafe_orders (day, number, table_no, items, total, note, status, created_at) " +
    "SELECT ?1, COALESCE(MAX(number), 0) + 1, ?2, ?3, ?4, ?5, 'Received', ?6 FROM cafe_orders WHERE day = ?1 RETURNING number"
  ).bind(day, table, JSON.stringify(items), total, note, now).first();
  const number = row.number;

  if (ref) await env.DB.prepare("INSERT OR IGNORE INTO order_refs (ref, number) VALUES (?, ?)").bind(ref, number).run();
  return reply({ number }, 201);
}

async function callWaiter(request, env) {
  const table = (await request.json().catch(() => null))?.table;
  if (!Number.isInteger(table) || table < 1 || table > TABLES) return reply({ error: "Invalid table" }, 400);
  // One open call per table, so repeated taps do not pile up
  await env.DB.prepare("INSERT OR IGNORE INTO waiter_calls (table_no, created_at) VALUES (?, ?)").bind(table, Date.now()).run();
  return reply({ ok: true }, 201);
}

const toOrder = (r) => ({
  id: r.id, number: r.number, table: r.table_no, items: JSON.parse(r.items),
  total: r.total, note: r.note, status: r.status, createdAt: r.created_at,
});

async function listOrders(env) {
  const { results } = await env.DB.prepare("SELECT * FROM cafe_orders ORDER BY id DESC LIMIT 100").all();
  return reply(results.map(toOrder));
}

async function updateStatus(request, env, id) {
  const { status } = (await request.json().catch(() => null)) || {};
  if (!STATUSES.includes(status)) return reply({ error: "Invalid update" }, 400);
  const row = await env.DB.prepare("UPDATE cafe_orders SET status = ? WHERE id = ? RETURNING *").bind(status, Number(id)).first();
  return row ? reply(toOrder(row)) : reply({ error: "Order not found" }, 404);
}
