/**
 * 主入口文件 - 初始化所有模块、导航切换
 * 加载顺序：searchable-select.js → auth.js → protocol.js → doc.js → history.js → app.js
 */

// --- 全局 DOM 引用 ---
const els = {
  navItems: document.querySelectorAll('.nav-item'),
  views: document.querySelectorAll('.view-section'),
  // Module & Protocol 可搜索下拉
  moduleSearchInput: document.getElementById('moduleSearchInput'),
  moduleDropdown: document.getElementById('moduleDropdown'),
  moduleSelectValue: document.getElementById('moduleSelectValue'),
  moduleSelectWrapper: document.getElementById('moduleSelectWrapper'),
  protocolSearchInput: document.getElementById('protocolSearchInput'),
  protocolDropdown: document.getElementById('protocolDropdown'),
  protocolSelectValue: document.getElementById('protocolSelectValue'),
  protocolSelectWrapper: document.getElementById('protocolSelectWrapper'),
  paramForm: document.getElementById('paramForm'),
  responseBox: document.getElementById('responseBox'),
  callBtn: document.getElementById('callBtn'),
  protocolDesc: document.getElementById('protocolDesc'),
  subCaseArea: document.getElementById('subCaseArea'),
  casePills: document.getElementById('casePills'),
  callTypeBadge: document.getElementById('callTypeBadge'),
  docTableBody: document.getElementById('docTableBody'),
  // 用户登录相关
  usernameInput: document.getElementById('usernameInput'),
  loginBtn: document.getElementById('loginBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  userLoggedOut: document.getElementById('userLoggedOut'),
  userLoggedIn: document.getElementById('userLoggedIn'),
  loggedUsername: document.getElementById('loggedUsername')
};

// --- 导航切换 ---
els.navItems.forEach(item => {
  item.addEventListener('click', () => {
    const tabName = item.dataset.tab;

    // 更新导航 UI
    els.navItems.forEach(n => n.classList.remove('active'));
    item.classList.add('active');

    // 切换视图
    els.views.forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${tabName}`).classList.add('active');

    // 特殊操作
    if (tabName === 'doc') DocModule.loadDocTable();
    if (tabName === 'history') HistoryModule.loadHistoryTable();
  });
});

// --- 初始化所有模块 ---
AuthModule.init();
ProtocolModule.init();
DocModule.init();
HistoryModule.init();
