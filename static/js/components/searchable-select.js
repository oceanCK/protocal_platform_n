/**
 * 可搜索下拉框通用组件
 * 用法: setupSearchableSelect(inputEl, dropdownEl, valueEl, wrapperEl, options)
 */
function setupSearchableSelect(inputEl, dropdownEl, valueEl, wrapperEl, options) {
  let allItems = [];  // [{value, label}]
  let selectedValue = null;
  let onSelect = options.onSelect || (() => {});

  function setItems(items) {
    allItems = items;
    renderDropdown('');
  }

  function renderDropdown(filter) {
    dropdownEl.innerHTML = '';
    const keyword = filter.toLowerCase();
    const filtered = allItems.filter(item => item.label.toLowerCase().includes(keyword));

    if (filtered.length === 0) {
      dropdownEl.innerHTML = '<div class="searchable-select-item disabled">无匹配结果</div>';
      return;
    }

    filtered.forEach(item => {
      const div = document.createElement('div');
      div.className = 'searchable-select-item' + (item.value === selectedValue ? ' active' : '');
      div.textContent = item.label;
      div.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectItem(item);
      });
      dropdownEl.appendChild(div);
    });
  }

  function selectItem(item) {
    selectedValue = item.value;
    valueEl.value = item.value;
    inputEl.value = item.label;
    closeDropdown();
    onSelect(item);
  }

  function openDropdown() {
    renderDropdown(inputEl.value === getSelectedLabel() ? '' : inputEl.value);
    wrapperEl.classList.add('open');
  }

  function closeDropdown() {
    wrapperEl.classList.remove('open');
  }

  function getSelectedLabel() {
    const found = allItems.find(i => i.value === selectedValue);
    return found ? found.label : '';
  }

  inputEl.addEventListener('focus', () => {
    inputEl.select();
    openDropdown();
  });

  // 已聚焦状态下点击也能展开下拉列表
  inputEl.addEventListener('click', () => {
    if (!wrapperEl.classList.contains('open')) {
      inputEl.select();
      openDropdown();
    }
  });

  inputEl.addEventListener('input', () => {
    renderDropdown(inputEl.value);
    wrapperEl.classList.add('open');
  });

  inputEl.addEventListener('blur', () => {
    setTimeout(() => {
      // 恢复选中值或清空
      if (selectedValue) {
        inputEl.value = getSelectedLabel();
      } else {
        inputEl.value = '';
      }
      closeDropdown();
    }, 150);
  });

  function reset(placeholder) {
    selectedValue = null;
    valueEl.value = '';
    inputEl.value = '';
    allItems = [];
    dropdownEl.innerHTML = '';
    if (placeholder) inputEl.placeholder = placeholder;
  }

  function setEnabled(enabled) {
    inputEl.disabled = !enabled;
  }

  return { setItems, reset, selectItem, setEnabled };
}
