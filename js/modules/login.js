// Xử lý các chức năng của trang đăng nhập
App.ready(() => {

    const password = document.getElementById("password");
    const togglePw = document.getElementById("togglePw");

    togglePw.addEventListener("click", () => {

        const isHidden = password.type === "password";
        if (isHidden) {
            password.type = "text";
            togglePw.textContent = "🙈";
            togglePw.setAttribute("aria-label", "Ẩn mật khẩu");
        } else {
            password.type = "password";
            togglePw.textContent = "👁️";
            togglePw.setAttribute("aria-label", "Hiện mật khẩu");
        }
    });
    const form = document.getElementById("loginForm");
    const error = document.getElementById("loginErr");
    const submit = form.querySelector('[type="submit"]');
    form.noValidate = true;
    App.liveClear(form);
    form.addEventListener("input", () => error.classList.add("hidden"));

    // Chỉ điền các tài khoản mẫu được chỉ định trong dữ liệu gốc.
    const demos = [
        ["student", "Học sinh", "han.student@melodedu.vn"],
        ["teacher", "Giáo viên", "ha.teacher@melodedu.vn"],
        ["admin", "Quản trị viên", "admin@melodedu.vn"]
    ];
    for (const [role, label, email] of demos) {
        const sample = window.MELODEDU_SEED.users.find(u => u.email === email && u.role === role);
        if (!sample) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-sm";
        button.textContent = label;
        button.addEventListener("click", () => {
            if (submit.disabled) return;
            if (password.type === "text") togglePw.click();
            form.elements.email.value = sample.email;
            password.value = sample.password;
            for (const input of [form.elements.email, password]) {
                input.dispatchEvent(new Event("input", { bubbles: true }));
            }
            password.focus();
        });
        document.getElementById("demoAccounts").append(button);
        if (App.qs("demo") === role) button.click();
    }

    document.getElementById("switchAccount").addEventListener("click", () => {
        Auth.logout();
        location.replace("login.html");
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submit.disabled) return;
        error.classList.add("hidden");
        const values = App.checkForm(form, {
            email: { label: "Email", required: true, email: true },
            password: { label: "Mật khẩu", required: true, minLength: 6 }
        });
        if (!values) return;
        App.setBusy(submit, true, "Đang đăng nhập…");
        try {
            const session = await Auth.login(values.email, password.value);
            const next = App.qs("next") || "";
            const allowed = ["profile.html", "settings.html", "notifications.html"].includes(next)
                || (next.startsWith(session.role + "-") && /^[a-z-]+\.html$/.test(next));
            const dashboard = Auth.homeFor(session.role);
            const targets = allowed && next !== dashboard ? [next, dashboard] : [dashboard];
            for (const target of targets) {
                try {
                    const response = await fetch(target, { method: "HEAD" });
                    if (response.ok) {
                        location.replace(target);
                        return;
                    }
                } catch {
                    // Bản chạy cục bộ có thể chưa tích hợp trang đích.
                }
            }
            form.reset();
            form.classList.add("hidden");
            document.getElementById("demoPanel").classList.add("hidden");
            const success = document.getElementById("loginOk");
            success.classList.remove("hidden");
            success.focus();
        } catch (err) {
            error.textContent = err.message;
            error.classList.remove("hidden");
            App.setBusy(submit, false);
        }
    });
});
