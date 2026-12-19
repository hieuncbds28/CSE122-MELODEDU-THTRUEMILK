App.ready(async user => {
    const info = document.getElementById("infoForm");
    const pw = document.getElementById("pwForm");
    const status = document.getElementById("profileStatus");
    const root = document.getElementById("profileRoot");
    let className = "Chưa gán lớp";

    function display(me) {
        const identity = document.getElementById("identity");
        const role = App.ROLE_LABEL[me.role];
        identity.textContent = [me.name, me.email, role].join(" · ");
        if (me.role === "student") {
            const stats = App.practiceStats(me.id);
            const summary = document.createElement("p");
            summary.textContent = className + " · " + stats.total + " hoạt động · Chuỗi luyện tập " + stats.streak + " ngày";
            identity.append(summary);
        }
        document.querySelector(".sidebar-foot strong").textContent = me.name;
        document.querySelector("#userBtn .hide-sm").textContent = me.name.split(" ").pop();
        document.querySelectorAll(".sidebar-foot .avatar, #userBtn .avatar").forEach(el => {
            el.textContent = App.initials(me.name);
        });
    }

    function bind(form, rules, save, text) {
        const button = form.querySelector("button");
        const result = form.querySelector('[role="status"]');
        form.noValidate = true;
        App.liveClear(form);
        form.addEventListener("input", () => result.textContent = "");
        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (button.disabled) return;
            result.textContent = "";
            const data = App.checkForm(form, rules);
            if (!data) return;
            App.setBusy(button, true, "Đang lưu…");
            try {
                await save(data);
                result.className = "alert alert-success mt";
                result.textContent = text;
            } catch (err) {
                result.className = "alert alert-error mt";
                result.textContent = err.message;
            } finally {
                App.setBusy(button, false);
            }
        });
        button.disabled = false;
    }

    root.classList.add("hidden");
    status.textContent = "Đang tải hồ sơ…";
    try {
        const me = await API.get("users", user.id);
        if (!me) throw new Error("Không tìm thấy hồ sơ.");
        if (me.role === "student" && me.classId) {
            const group = await API.get("classes", me.classId);
            className = group?.name || "Không tìm thấy lớp";
        }
        display(me);
        for (const key of ["name", "phone", "bio"]) info.elements[key].value = me[key] || "";
        root.classList.remove("hidden");
        status.textContent = "";
    } catch (err) {
        status.textContent = err.message + " ";
        const retry = document.createElement("button");
        retry.className = "btn";
        retry.textContent = "Thử lại";
        retry.onclick = () => location.reload();
        status.append(retry);
        return;
    }

    bind(info, {
        name: { label: "Họ và tên", required: true, minLength: 3, maxLength: 60 },
        phone: { pattern: /^\+?\d(?: *\d){8,13}$/, patternMsg: "Nhập từ 9 đến 14 chữ số, có thể bắt đầu bằng +." },
        bio: { label: "Giới thiệu", maxLength: 200 }
    }, async data => {
        const updated = await API.update("users", user.id, data);
        App.user = Auth.snapshot(updated);
        display(updated);
    }, "Đã lưu thông tin cá nhân.");

    const fields = pw.elements;
    bind(pw, {
        old: { label: "Mật khẩu hiện tại", required: true },
        n1: { label: "Mật khẩu mới", required: true, minLength: 6 },
        n2: { required: true, label: "Mật khẩu nhập lại",
            validate: () => fields.n1.value === fields.n2.value ? "" : "Mật khẩu nhập lại chưa khớp." }
    }, async () => {
        const old = fields.old.value, password = fields.n1.value;
        const latest = await API.get("users", user.id);
        if (old !== latest.password) throw new Error("Mật khẩu hiện tại chưa đúng.");
        if (old === password) throw new Error("Hãy chọn mật khẩu khác mật khẩu hiện tại.");
        await API.update("users", user.id, { password });
        pw.reset();
    }, "Đã đổi mật khẩu.");
});
