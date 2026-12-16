App.ready(() => {
    const form = document.getElementById("regForm");
    const fields = form.elements;
    const submit = form.querySelector('[type="submit"]');
    const error = document.getElementById("regErr");
    const success = document.getElementById("regOk");
    const status = document.getElementById("classStatus");
    const classes = new Map();

    function updateRole() {
        const student = fields.role.value === "student";
        document.getElementById("classField").classList.toggle("hidden", !student);
        fields.classId.disabled = !student || !classes.size;
    }

    async function loadClasses() {
        status.textContent = "Đang tải danh sách lớp…";
        try {
            const rows = await API.list("classes", { status: "active" });
            for (const row of rows) {
                classes.set(String(row.id), row.id);
                fields.classId.add(new Option(row.name, row.id));
            }
            status.textContent = rows.length ? "" : "Chưa có lớp đang hoạt động.";
        } catch {
            status.textContent = "Không tải được lớp. Bạn vẫn có thể đăng ký và chọn lớp sau.";
        }
        updateRole();
    }

    fields.role.addEventListener("change", updateRole);
    updateRole();
    loadClasses();
    App.liveClear(form);
    form.addEventListener("input", () => error.classList.add("hidden"));
    form.noValidate = true;

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submit.disabled) return;
        error.classList.add("hidden");
        const values = App.checkForm(form, {
            name: { label: "Họ và tên", required: true, minLength: 3, maxLength: 60 },
            email: { label: "Email", required: true, email: true },
            password: { label: "Mật khẩu", required: true, minLength: 6 },
            confirm: {
                label: "Nhập lại mật khẩu", required: true,
                validate: () => fields.confirm.value === fields.password.value ? "" : "Mật khẩu nhập lại chưa khớp."
            },
            role: { required: true, label: "Vai trò", pattern: /^(student|teacher)$/ },
            agree: { required: true, requiredMsg: "Vui lòng xác nhận mục đích sử dụng." }
        });
        if (!values) return;

        const teacher = values.role === "teacher";
        const email = values.email.toLowerCase();
        const account = {
            name: values.name, email, password: fields.password.value, role: values.role,
            status: teacher ? "pending" : "active",
            classId: teacher ? null : (classes.get(fields.classId.value) ?? null),
            phone: "", bio: "", avatarColor: "#6d4aff"
        };
        App.setBusy(submit, true, "Đang tạo tài khoản…");
        const controls = Array.from(fields).filter(control => !control.disabled);
        controls.forEach(control => control.disabled = true);
        try {
            const found = await API.list("users", { email }, { noSim: true });
            if (found.length) throw new Error("Email đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.");
            const user = await API.create("users", account);
            if (teacher) {
                API.notify(1, "user", "Giáo viên mới chờ duyệt",
                    user.name + " đăng ký tài khoản giáo viên.", "admin-user-management.html");
            }
            form.reset();
            form.classList.add("hidden");
            success.textContent = teacher
                ? "Đăng ký thành công. Tài khoản giáo viên đang chờ quản trị viên duyệt."
                : "Đăng ký thành công. Bạn có thể đăng nhập ngay.";
            success.classList.remove("hidden");
            success.focus();
        } catch (err) {
            controls.forEach(control => control.disabled = false);
            updateRole();
            App.setBusy(submit, false);
            error.textContent = err.message || "Không thể tạo tài khoản. Vui lòng thử lại.";
            error.classList.remove("hidden");
            error.focus();
        }
    });
    submit.disabled = false;
});
