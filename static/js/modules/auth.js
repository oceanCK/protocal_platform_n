/**
 * 用户登录/登出模块
 * 依赖: 全局 els 对象中包含用户相关 DOM 元素
 */
const AuthModule = (function () {
  let currentUsername = localStorage.getItem('protocol_platform_user') || null;

  function getCurrentUser() {
    return currentUsername;
  }

  function updateUserUI() {
    if (currentUsername) {
      els.userLoggedOut.style.display = 'none';
      els.userLoggedIn.style.display = 'block';
      els.loggedUsername.textContent = currentUsername;
    } else {
      els.userLoggedOut.style.display = 'block';
      els.userLoggedIn.style.display = 'none';
      els.loggedUsername.textContent = '';
    }
  }

  function doLogin(username) {
    if (!username) {
      alert('请输入用户名');
      return;
    }

    fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username })
    })
      .then(res => res.json())
      .then(data => {
        if (data.ok) {
          currentUsername = data.username;
          localStorage.setItem('protocol_platform_user', currentUsername);
          updateUserUI();
          els.usernameInput.value = '';
        } else {
          alert('登录失败: ' + (data.error || '未知错误'));
        }
      })
      .catch(err => alert('登录失败: ' + err));
  }

  function doLogout() {
    currentUsername = null;
    localStorage.removeItem('protocol_platform_user');
    fetch('/api/logout', { method: 'POST' }).catch(() => {});
    updateUserUI();
  }

  function init() {
    // 事件绑定
    els.loginBtn.addEventListener('click', () => doLogin(els.usernameInput.value.trim()));
    els.usernameInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') doLogin(els.usernameInput.value.trim());
    });
    els.logoutBtn.addEventListener('click', doLogout);

    // 页面加载时，如果有保存的用户名，自动登录恢复 session
    if (currentUsername) {
      fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: currentUsername })
      }).catch(() => {});
    }
    updateUserUI();
  }

  return { init, getCurrentUser };
})();
