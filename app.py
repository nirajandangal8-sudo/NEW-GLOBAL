import os, sqlite3, secrets
from functools import wraps
from flask import (Flask, g, request, session, redirect, url_for, render_template,
                   jsonify, send_from_directory, abort, flash)

ROOT = os.path.dirname(os.path.abspath(__file__))
DB, UP = os.path.join(ROOT, "shop.db"), os.path.join(ROOT, "uploads")
KEYS = ["phone", "whatsapp", "email", "address", "service_area", "directions",
        "hours", "facebook", "instagram", "currency"]
PW = os.environ.get("ADMIN_PASSWORD")  # no default password on purpose
app = Flask(__name__, static_folder=None)
app.secret_key = os.environ.get("SECRET_KEY") or secrets.token_hex(16)
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax",
                  MAX_CONTENT_LENGTH=5 * 1024 * 1024)

def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close(_):
    d = g.pop("db", None)
    if d:
        d.close()

with sqlite3.connect(DB) as c:
    c.executescript("""
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, brand TEXT, category TEXT, description TEXT, details TEXT,
      price REAL DEFAULT 0, stock INTEGER DEFAULT 0, image TEXT, active INTEGER DEFAULT 1);""")

def admin(f):
    @wraps(f)
    def w(*a, **k):
        return f(*a, **k) if session.get("ok") else redirect(url_for("login"))
    return w

def num(v, t):
    try:
        return max(t(v), 0)
    except (TypeError, ValueError):
        return 0

def fields():
    f = request.form
    img, up = f.get("image", "").strip(), request.files.get("photo")
    if up and up.filename and up.filename.rsplit(".", 1)[-1].lower() in {"png", "jpg", "jpeg", "webp"}:
        os.makedirs(UP, exist_ok=True)
        name = secrets.token_hex(6) + "." + up.filename.rsplit(".", 1)[-1].lower()
        up.save(os.path.join(UP, name))
        img = "/uploads/" + name
    t = lambda k: f.get(k, "").strip()
    return [t("name"), t("brand"), t("category"), t("description"), t("details"),
            num(f.get("price"), float), num(f.get("stock"), int), img, 1 if f.get("active") else 0]

@app.route("/admin/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        if PW and secrets.compare_digest(request.form.get("password", "").encode(), PW.encode()):
            session["ok"] = True
            return redirect(url_for("dash"))
        flash("Wrong password, or ADMIN_PASSWORD has not been set.")
    return render_template("admin.html", login=True)

@app.route("/admin/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

@app.route("/admin")
@admin
def dash():
    s = {r["key"]: r["value"] for r in db().execute("SELECT * FROM settings")}
    ps = db().execute("SELECT * FROM products ORDER BY id DESC").fetchall()
    return render_template("admin.html", s=s, keys=KEYS, products=ps)

@app.post("/admin/settings")
@admin
def save_settings():
    for k in KEYS:
        db().execute("INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                     (k, request.form.get(k, "").strip()))
    db().commit()
    flash("Business details saved.")
    return redirect(url_for("dash"))

@app.post("/admin/product")
@app.post("/admin/product/<int:pid>")
@admin
def save_product(pid=None):
    v = fields()
    if not v[0]:
        flash("Product name is required.")
    elif pid:
        db().execute("UPDATE products SET name=?,brand=?,category=?,description=?,details=?,price=?,stock=?,image=?,active=? WHERE id=?", v + [pid])
        db().commit(); flash("Product saved.")
    else:
        db().execute("INSERT INTO products(name,brand,category,description,details,price,stock,image,active) VALUES(?,?,?,?,?,?,?,?,?)", v)
        db().commit(); flash("Product added.")
    return redirect(url_for("dash"))

@app.post("/admin/delete/<int:pid>")
@admin
def delete(pid):
    db().execute("DELETE FROM products WHERE id=?", (pid,))
    db().commit()
    flash("Product deleted.")
    return redirect(url_for("dash"))

@app.get("/api/settings")
def api_settings():
    return jsonify({r["key"]: r["value"] for r in db().execute("SELECT * FROM settings") if r["value"]})

@app.get("/api/products")
def api_products():
    q = "SELECT id,name,brand,category,description,details,price,stock,image FROM products WHERE active=1 ORDER BY id DESC"
    return jsonify([dict(r) for r in db().execute(q)])

OK = {"css", "js", "assets", "uploads", "docs"}  # only these folders are public
@app.route("/")
def home():
    return send_from_directory(ROOT, "index.html")

@app.route("/<path:p>")
def files(p):
    if p.split("/")[0] in OK or p in ("index.html", "robots.txt", "sitemap.xml"):
        return send_from_directory(ROOT, p)
    abort(404)

if __name__ == "__main__":
    app.run(port=5000)
