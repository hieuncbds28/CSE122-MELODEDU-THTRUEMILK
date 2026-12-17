// Chỉ dùng cho bản mô phỏng. Mã hiện trên màn hình thay cho email.
App.ready(() => {
    const request = document.getElementById("step1");
    const reset = document.getElementById("step2");
    const restart = document.getElementById("restart");
    const error = document.getElementById("fpErr");
    const message = document.getElementById("fpOk");
    let challenge = null;

    function announce(box, text) {
        box.textContent = text;
        box.classList.remove("hidden");
        box.focus();
    }

    function handle(form, busyText, action) {
        const button = form.querySelector('[type="submit"]');
        form.noValidate = true;
        App.liveClear(form);
        form.addEventListener("input", () => error.classList.add("hidden"));
        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (button.disabled) return;
            error.classList.add("hidden");
            App.setBusy(button, true, busyText);
            restart.disabled = true;
            try {
                await action();
            } catch (err) {
                announce(error, err.message || "Có lỗi xảy ra. Hãy thử lại.");
            } finally {
                App.setBusy(button, false);
                restart.disabled = false;
            }
        });
        button.disabled = false;
    }

    handle(request, "Đang kiểm tra email…", async () => {
        const data = App.checkForm(request, { email: { label: "Email", required: true, email: true } });
        if (!data) return;
        const [user] = await API.list("users", { email: data.email.toLowerCase() });
        if (!user) throw new Error("Không tìm thấy tài khoản. Hãy kiểm tra lại email.");
        const code = String(100000 + Math.floor(Math.random() * 900000));
        challenge = { id: user.id, code };
        request.classList.add("hidden");
        reset.classList.remove("hidden");
        announce(message, "Mã xác nhận mô phỏng của bạn là " + code);
        reset.elements.code.focus();
    });

    restart.addEventListener("click", () => {
        challenge = null;
        reset.reset();
        for (const input of reset.querySelectorAll("input")) {
            input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        reset.classList.add("hidden");
        message.classList.add("hidden");
        message.textContent = "";
        request.classList.remove("hidden");
        request.elements.email.focus();
    });

    handle(reset, "Đang lưu mật khẩu…", async () => {
        if (!challenge) return;
        const fields = reset.elements;
        const values = App.checkForm(reset, {
            code: {
                label: "Mã xác nhận", required: true, pattern: /^[0-9]{6}$/,
                patternMsg: "Nhập đủ 6 chữ số.",
                validate: value => value === challenge.code ? "" : "Mã xác nhận chưa đúng."
            },
            newpw: { label: "Mật khẩu mới", required: true, minLength: 6 },
            newpw2: {
                label: "Mật khẩu nhập lại", required: true,
                validate: () => fields.newpw.value === fields.newpw2.value ? "" : "Hai mật khẩu chưa khớp."
            }
        });
        if (!values) return;
        await API.update("users", challenge.id, { password: fields.newpw.value });
        if (Auth.session()?.id === challenge.id) Auth.logout();
        challenge = null;
        reset.reset();
        reset.classList.add("hidden");
        announce(message, "Đã đổi mật khẩu. Hãy đăng nhập lại bằng mật khẩu mới.");
    });
});
