App.ready(() => {
    const form = document.getElementById("settingsForm");
    const fields = form.elements;
    const result = document.getElementById("settingsResult");
    const submit = form.querySelector('[type="submit"]');
    const keys = ["theme", "labelStyle", "timbre", "apiMode", "simulate"];
    const base = "http://localhost:3000";

    function show(text, error = false) {
        result.className = "alert mt " + (error ? "alert-error" : "alert-success");
        result.textContent = text;
    }

    function render() {
        const settings = Settings.get();
        for (const key of keys) fields[key].value = settings[key];
        fields.volume.value = Math.round(settings.volume * 100);
        fields.level.value = fields.volume.value + "%";
        MelodAudio.setVolume(settings.volume);
        App.applyTheme();
        document.querySelectorAll("[data-theme-btn]").forEach(button => {
            button.textContent = document.documentElement.dataset.theme === "dark" ? "☀️" : "🌙";
        });
    }

    document.addEventListener("themechange", () => fields.theme.value = Settings.get().theme);
    form.addEventListener("input", () => {
        fields.level.value = fields.volume.value + "%";
        result.textContent = "";
        result.className = "";
    });
    fields.preview.onclick = () => {
        try {
            MelodAudio.ensure();
            MelodAudio.setVolume(Number(fields.volume.value) / 100);
            MelodAudio.playNote("C4", 0.8, { timbre: fields.timbre.value });
        } catch (err) {
            show(err.message, true);
        }
    };

    async function save(reset) {
        if (submit.disabled) return;
        const previous = Settings.get();
        const patch = Object.fromEntries(keys.map(key => [key, fields[key].value]));
        patch.volume = Number(fields.volume.value) / 100;
        patch.apiBase = base;
        const mode = reset ? "local" : patch.apiMode;
        const changed = previous.apiMode !== mode;
        App.setBusy(submit, true, "Đang lưu…");
        fields.defaults.disabled = true;
        try {
            if (changed && mode === "server") {
                const response = await fetch(base + "/users?_limit=1", { signal: AbortSignal.timeout(4000) });
                if (!response.ok || !Array.isArray(await response.json())) throw new Error();
            }
            if (reset) Settings.reset();
            else Settings.set(patch);
            const saved = Settings.get();
            if (!reset && Object.keys(patch).some(key => saved[key] !== patch[key])) {
                show("Không lưu được. Hãy kiểm tra quyền lưu dữ liệu của trình duyệt.", true);
                return;
            }
            render();
            if (changed) {
                Auth.logout();
                location.replace("login.html");
                return;
            }
            show(reset ? "Đã khôi phục cài đặt mặc định." : "Đã lưu cài đặt.");
        } catch {
            show(changed && mode === "server" ? "Không kết nối được JSON Server. Vẫn dùng dữ liệu hiện tại." : "Không thể lưu cài đặt.", true);
        } finally {
            App.setBusy(submit, false);
            fields.defaults.disabled = false;
        }
    }

    form.onsubmit = event => { event.preventDefault(); save(false); };
    fields.defaults.onclick = () => save(true);
    render();
    for (const button of form.querySelectorAll("button")) button.disabled = false;
});
