const BB_COMMENTS = (() => {
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

    function fields(body, rating) {
        const area = el("textarea"); area.maxLength = 500; area.rows = 3; area.value = body || ""; area.placeholder = "Write a comment (500 characters max)";
        area.setAttribute("aria-label", "Comment");
        const sel = el("select"); sel.setAttribute("aria-label", "Rating");
        [["", "No rating"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]].forEach(([v, t]) => {
            const o = el("option", "", t); o.value = v; if (String(rating || "") === v) o.selected = true; sel.append(o);
        });
        return { area, sel };
    }
    const payload = (f) => { const p = { body: f.area.value.trim() }; if (f.sel.value) p.rating = Number(f.sel.value); return p; };

    function attach(card, type, id) {
        const base = `/comments/${type}/${id}`;
        const btn = el("button", "linkbtn", "Comments"); btn.type = "button";
        const box = el("div", "comments"); box.hidden = true;
        card.append(btn, box);

        async function load() {
            box.textContent = "Loading...";
            try { draw((await BB_AUTH.api(base)).items); } catch (e) { box.textContent = e.message; }
        }
        btn.addEventListener("click", () => { box.hidden = !box.hidden; if (!box.hidden) load(); });

        function draw(items) {
            box.textContent = "";
            const rated = items.filter((c) => c.rating);
            const avg = rated.length ? (rated.reduce((s, c) => s + c.rating, 0) / rated.length).toFixed(1) : null;
            box.append(el("p", "meta", items.length + (items.length === 1 ? " comment" : " comments") + (avg ? ", average rating " + avg + "/5" : "")));
            items.forEach((c) => box.append(row(c)));
            box.append(newForm());
        }

        function row(c) {
            const wrap = el("div", "comment");
            const me = BB_AUTH.nickname();
            wrap.append(
                el("p", "meta", c.authorName + (c.rating ? " rated " + c.rating + "/5" : "") + ", " + new Date(c.createdAt).toLocaleDateString() + (c.updatedAt ? " (edited)" : "")),
                el("p", "", c.body)
            );
            if (me && c.authorName === me) {
                const edit = el("button", "linkbtn", "Edit"); edit.type = "button";
                const del = el("button", "linkbtn", "Delete"); del.type = "button";
                edit.addEventListener("click", () => { wrap.textContent = ""; wrap.append(editForm(c)); });
                del.addEventListener("click", async () => {
                    if (!confirm("Delete this comment?")) return;
                    try { await BB_AUTH.api(`${base}/${c.commentId}`, true, { method: "DELETE" }); load(); } catch (e) { box.prepend(el("p", "msg", e.message)); }
                });
                wrap.append(edit, del);
            } else if (BB_AUTH.token()) {
                const a = el("a", "linkbtn", "Message"); a.href = "/messages.html?with=" + encodeURIComponent(c.authorName);
                wrap.append(a);
            }
            return wrap;
        }

        function editForm(c) {
            const f = fields(c.body, c.rating), msg = el("p", "msg");
            const save = el("button", "primary small", "Save"); save.type = "button";
            const cancel = el("button", "linkbtn", "Cancel"); cancel.type = "button";
            save.addEventListener("click", async () => {
                try { await BB_AUTH.api(`${base}/${c.commentId}`, true, { method: "PUT", body: payload(f) }); load(); } catch (e) { msg.textContent = e.message; }
            });
            cancel.addEventListener("click", load);
            const wrap = el("div"); wrap.append(f.area, f.sel, save, cancel, msg);
            return wrap;
        }

        function newForm() {
            if (!BB_AUTH.token()) {
                const p = el("p", "meta", "Log in to comment. "); const a = el("a", "", "Log in"); a.href = "/login.html"; p.append(a); return p;
            }
            const f = fields(), msg = el("p", "msg");
            const post = el("button", "primary small", "Post"); post.type = "button";
            post.addEventListener("click", async () => {
                msg.textContent = "Posting...";
                try { await BB_AUTH.api(base, true, { method: "POST", body: payload(f) }); load(); } catch (e) { msg.textContent = e.message; }
            });
            const wrap = el("div", "newcomment"); wrap.append(f.area, f.sel, post, msg);
            return wrap;
        }
    }
    return { attach };
})();