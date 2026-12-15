/* 403.html / 404.html – nút "Về trang của tôi" dẫn đúng khu vực theo vai trò */
App.ready(user => {
  const b = App.$('#homeBtn'); if (!b) return;
  if (user) { b.textContent = 'Về trang của tôi'; b.href = Auth.homeFor(user.role); }
});
