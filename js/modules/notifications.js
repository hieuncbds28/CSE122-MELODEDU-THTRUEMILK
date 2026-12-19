App.ready(user => {
    const list = document.getElementById("list");
    const template = document.getElementById("notice");
    const filter = document.getElementById("filter");
    const markAll = document.getElementById("markAll");
    const summary = document.getElementById("summary");
    const error = document.getElementById("noticeError");
    let rows = [];

    function fail(err) {
        document.getElementById("errorText").textContent = err.message || "Không kết nối được dữ liệu.";
        error.classList.remove("hidden");
    }

    function render() {
        const unread = rows.filter(row => !row.read);
        const shown = rows.filter(row => filter.value === "all" || (row.read ? "read" : "unread") === filter.value);
        markAll.disabled = !unread.length;
        filter.disabled = !rows.length;
        summary.textContent = unread.length + " chưa đọc · Hiển thị " + shown.length + " / " + rows.length;
        list.replaceChildren();
        if (!shown.length) {
            list.textContent = !rows.length ? "Chưa có thông báo." :
                filter.value === "unread" ? "Bạn đã đọc hết thông báo." : "Chưa có thông báo đã đọc.";
        }
        for (const row of shown) {
            const item = template.content.firstElementChild.cloneNode(true);
            item.classList.toggle("unread", !row.read);
            item.querySelector("h3").textContent = row.title;
            item.querySelector("p").textContent = row.message;
            item.querySelector("span").textContent = (row.read ? "Đã đọc" : "Chưa đọc") + " · " + App.timeAgo(row.createdAt);
            const button = item.querySelector("button");
            if (row.read) button.remove();
            else {
                button.setAttribute("aria-label", "Đánh dấu đã đọc: " + row.title);
                button.onclick = () => mark([row]);
            }
            list.append(item);
        }
    }

    async function load() {
        error.classList.add("hidden");
        filter.disabled = markAll.disabled = true;
        summary.textContent = "Đang tải thông báo…";
        list.replaceChildren();
        try {
            rows = await API.list("notifications", { userId: user.id, _sort: "createdAt", _order: "desc" });
            render();
        } catch (err) {
            summary.textContent = "Không tải được thông báo.";
            fail(err);
        }
    }

    async function mark(items) {
        filter.disabled = markAll.disabled = true;
        list.querySelectorAll("button").forEach(button => button.disabled = true);
        error.classList.add("hidden");
        summary.textContent = "Đang cập nhật…";
        const results = await Promise.allSettled(items.map(async row => {
            await API.update("notifications", row.id, { read: true });
            row.read = true;
        }));
        render();
        App.refreshBell();
        const failed = results.find(result => result.status === "rejected");
        if (failed) fail(failed.reason);
        else App.toast("Đã cập nhật " + items.length + " thông báo.", "success");
    }

    filter.onchange = render;
    document.getElementById("retry").onclick = load;
    markAll.onclick = () => mark(rows.filter(row => !row.read));
    load();
});
