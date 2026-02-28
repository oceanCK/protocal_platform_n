/**
 * 协议清单(文档)模块
 * 依赖: els.docTableBody
 */
const DocModule = (function () {
  let docLoaded = false;

  function loadDocTable() {
    if (docLoaded) return;

    fetch('/api/doc')
      .then(res => res.json())
      .then(list => {
        els.docTableBody.innerHTML = '';
        list.forEach(item => {
          const tr = document.createElement('tr');

          // Target Info
          let target = '-';
          if (item.target_config) {
            if (item.target_config.url) {
              target = item.target_config.url;
            } else if (item.target_config.host && item.target_config.port) {
              target = `${item.target_config.host}:${item.target_config.port}`;
            }
          }

          tr.innerHTML =
            `<td>#${item.id}</td>
             <td><span style="font-weight:600;">${item.name}</span></td>
             <td><span class="code-snippet">${item.call_type}</span></td>
             <td style="color:#6b7280; font-size:13px;">${item.description || '-'}</td>
             <td style="font-size:13px;">${target}</td>`;
          els.docTableBody.appendChild(tr);
        });
        docLoaded = true;
      });
  }

  function init() {
    // 初始化时不加载，等导航切换时加载
  }

  return { init, loadDocTable };
})();
