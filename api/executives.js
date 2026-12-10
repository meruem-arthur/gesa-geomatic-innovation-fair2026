// Public: the organising team shown on the About page. Managed from the GESA admin panel.
const pool = require("./_db");

let ready;
const ensure = () => ready || (ready = pool.query(
  `CREATE TABLE IF NOT EXISTS fair_executives (
     id SERIAL PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
     detail TEXT, phone TEXT, email TEXT, sort_order INT NOT NULL DEFAULT 0)`
).catch((e) => { ready = null; throw e; }));

module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensure();
    const r = await pool.query("SELECT name, role, detail, phone, email FROM fair_executives ORDER BY sort_order, id");
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({ executives: r.rows });
  } catch (err) {
    console.error("executives error:", err.message);
    return res.status(500).json({ error: "Server error" });
  }
};
