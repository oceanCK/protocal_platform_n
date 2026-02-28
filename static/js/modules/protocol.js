/**
 * 协议测试模块
 * 包含: 模块/用例选择、表单渲染、原始输入模式切换、发起调用
 * 依赖: setupSearchableSelect, els
 */
const ProtocolModule = (function () {
  let currentProtocolData = null;
  let moduleSelect = null;
  let protocolSelect = null;
  // 参数输入模式: 'form' | 'raw'
  let paramInputMode = 'form';

  /**
   * 获取当前协议数据 (供外部使用，如 app.js)
   */
  function getCurrentProtocol() {
    return currentProtocolData;
  }

  /**
   * 切换参数输入模式: 表单 ↔ 原始输入
   */
  function toggleParamMode() {
    const formContainer = els.paramForm;
    const rawContainer = document.getElementById('paramRawInput');
    const toggleBtn = document.getElementById('paramModeToggle');

    if (paramInputMode === 'form') {
      // 切换到原始输入模式 —— 将当前表单值序列化为 JSON
      const currentParams = gatherFormParams();
      rawContainer.value = JSON.stringify(currentParams, null, 2);
      formContainer.style.display = 'none';
      rawContainer.style.display = 'block';
      toggleBtn.innerHTML = '<i class="fa-solid fa-list"></i> 表单模式';
      toggleBtn.title = '切换为表单模式';
      paramInputMode = 'raw';
    } else {
      // 切换回表单模式
      formContainer.style.display = 'block';
      rawContainer.style.display = 'none';
      toggleBtn.innerHTML = '<i class="fa-solid fa-code"></i> 输入框模式';
      toggleBtn.title = '切换为原始JSON输入框模式';
      paramInputMode = 'form';
    }
  }

  /**
   * 从表单中收集参数
   */
  function gatherFormParams() {
    const params = {};
    const formData = new FormData(els.paramForm);
    for (const [key, value] of formData.entries()) {
      const trimmed = value.trim();
      if (trimmed === 'true') {
        params[key] = true;
      } else if (trimmed === 'false') {
        params[key] = false;
      } else if (trimmed !== '' && !isNaN(trimmed) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
        params[key] = Number(trimmed);
      } else {
        params[key] = value;
      }
    }
    return params;
  }

  /**
   * 从原始输入框中收集参数
   */
  function gatherRawParams() {
    const rawContainer = document.getElementById('paramRawInput');
    const text = rawContainer.value.trim();
    if (!text) return {};
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed;
      }
      // 如果输入的不是对象，当作字符串处理
      return { _raw: text };
    } catch (e) {
      // 不是合法 JSON，当作纯字符串参数
      return { _raw: text };
    }
  }

  /**
   * 收集当前模式下的请求参数
   */
  function gatherParams() {
    return paramInputMode === 'form' ? gatherFormParams() : gatherRawParams();
  }

  // ---- UI渲染 ----

  function renderProtocolUI(data) {
    els.protocolDesc.textContent = data.description || '暂无说明';
    els.callTypeBadge.textContent = (data.call_type || 'HTTP').toUpperCase();

    // 切回表单模式
    paramInputMode = 'form';
    els.paramForm.style.display = 'block';
    document.getElementById('paramRawInput').style.display = 'none';
    const toggleBtn = document.getElementById('paramModeToggle');
    if (toggleBtn) {
      toggleBtn.innerHTML = '<i class="fa-solid fa-code"></i> 输入框模式';
    }

    // Render Sub-cases (Pills)
    els.casePills.innerHTML = '';
    if (data.test_cases && data.test_cases.length > 0) {
      els.subCaseArea.style.display = 'block';

      // Default pill
      const defaultPill = createPill('默认', data.params, true);
      els.casePills.appendChild(defaultPill);

      data.test_cases.forEach(c => {
        const mergedParams = { ...data.params, ...c.params };
        const pill = createPill(c.name || 'Case', mergedParams, false);
        els.casePills.appendChild(pill);
      });
    } else {
      els.subCaseArea.style.display = 'none';
      renderForm(data.params);
    }
  }

  function createPill(label, params, isActive) {
    const btn = document.createElement('div');
    btn.className = 'pill' + (isActive ? ' active' : '');
    btn.textContent = label;
    btn.onclick = () => {
      document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      renderForm(params);
    };
    if (isActive) renderForm(params);
    return btn;
  }

  function renderForm(params) {
    els.paramForm.innerHTML = '';
    if (!params || Object.keys(params).length === 0) {
      els.paramForm.innerHTML = '<div style="color:#9ca3af; font-size:14px;">无需参数</div>';
      return;
    }

    for (const [key, conf] of Object.entries(params)) {
      const group = document.createElement('div');
      group.className = 'form-group';

      const label = document.createElement('label');
      label.className = 'label';
      label.textContent = key;

      let input;
      const val = (conf.default !== undefined) ? conf.default : '';

      if (typeof conf === 'object' && conf.type === 'boolean') {
        input = document.createElement('select');
        input.className = 'select';
        input.innerHTML = '<option value="true">True</option><option value="false">False</option>';
        input.value = String(val);
      } else {
        input = document.createElement('input');
        input.className = 'input';
        input.value = val;
        if (typeof conf === 'object' && conf.type === 'integer') {
          input.type = 'number';
        } else {
          input.type = 'text';
        }
      }

      input.name = key;
      group.appendChild(label);
      group.appendChild(input);
      els.paramForm.appendChild(group);
    }
  }

  // ---- 发起调用 ----

  function doCall() {
    if (!currentProtocolData) return alert('请先选择协议');

    els.callBtn.disabled = true;
    els.callBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 请求中...';
    els.responseBox.textContent = '请求中...';

    const payload = { params: gatherParams() };
    const concurrency = document.getElementById('concurrency').value;
    const withRandom = document.getElementById('withRandom').checked;

    payload.concurrency = concurrency;
    payload.with_random = withRandom;

    fetch(`/api/protocol/${currentProtocolData.id}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(data => {
        els.responseBox.textContent = JSON.stringify(data, null, 2);
      })
      .catch(err => {
        els.responseBox.textContent = 'Error: ' + err;
      })
      .finally(() => {
        els.callBtn.disabled = false;
        els.callBtn.innerHTML = '<i class="fa-solid fa-play" style="margin-right:8px;"></i> 发起调用';
      });
  }

  // ---- 初始化 ----

  function init() {
    // 初始化可搜索下拉框
    moduleSelect = setupSearchableSelect(
      els.moduleSearchInput, els.moduleDropdown, els.moduleSelectValue, els.moduleSelectWrapper,
      {
        onSelect: (item) => {
          protocolSelect.reset('加载中...');
          protocolSelect.setEnabled(false);
          currentProtocolData = null;
          els.paramForm.innerHTML = '';
          els.protocolDesc.textContent = '暂无说明';
          els.subCaseArea.style.display = 'none';

          fetch(`/api/protocols?module=${encodeURIComponent(item.value)}`)
            .then(res => res.json())
            .then(data => {
              protocolSelect.setEnabled(true);
              els.protocolSearchInput.placeholder = '搜索用例...';
              protocolSelect.setItems(data.map(p => ({ value: String(p.id), label: p.name })));
            });
        }
      }
    );

    protocolSelect = setupSearchableSelect(
      els.protocolSearchInput, els.protocolDropdown, els.protocolSelectValue, els.protocolSelectWrapper,
      {
        onSelect: (item) => {
          const id = item.value;
          if (!id) return;
          fetch(`/api/protocol/${id}`)
            .then(res => res.json())
            .then(data => {
              currentProtocolData = data;
              renderProtocolUI(data);
            });
        }
      }
    );

    // 加载模块列表
    fetch('/api/modules')
      .then(res => res.json())
      .then(data => {
        moduleSelect.setItems(data.map(m => ({ value: m, label: m })));
        els.moduleSearchInput.placeholder = '搜索模块...';
      });

    // 发起调用按钮
    els.callBtn.addEventListener('click', doCall);

    // 参数模式切换按钮
    const toggleBtn = document.getElementById('paramModeToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', toggleParamMode);
    }
  }

  return { init, getCurrentProtocol };
})();
