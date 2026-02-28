/**
 * 历史记录模块
 * 依赖: 页面中历史相关的 DOM 元素
 */
const HistoryModule = (function () {
  let historyLoaded = false;
  let historyEls = null;

  function loadHistoryTable(forceReload) {
    if (historyLoaded && !forceReload) return;

    const username = historyEls.filterUser.value.trim();
    const url = username ? `/api/history?username=${encodeURIComponent(username)}` : '/api/history';

    historyEls.tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #9ca3af;">加载中...</td></tr>';

    fetch(url)
      .then(res => res.json())
      .then(list => {
        historyEls.tableBody.innerHTML = '';

        if (list.length === 0) {
          historyEls.tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #9ca3af;">暂无历史记录</td></tr>';
          return;
        }

        list.forEach(item => {
          const tr = document.createElement('tr');
          const time = item.created_at ? new Date(item.created_at).toLocaleString('zh-CN') : '-';

          tr.innerHTML = `
            <td>#${item.id}</td>
            <td><span style="font-weight:500;">${item.username || '-'}</span></td>
            <td><span style="font-weight:600; color: #2563eb;">${item.protocol_name || '-'}</span></td>
            <td style="font-size:13px; color:#6b7280; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.target_url || '-'}</td>
            <td style="font-size:13px;">${time}</td>
            <td>
              <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="HistoryModule.viewDetail(${item.id})">
                <i class="fa-solid fa-eye"></i> 查看
              </button>
            </td>
          `;
          historyEls.tableBody.appendChild(tr);
        });

        historyLoaded = true;
      })
      .catch(err => {
        historyEls.tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #ef4444;">加载失败: ${err}</td></tr>`;
      });
  }

  function viewDetail(id) {
    fetch(`/api/history/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          alert('记录不存在');
          return;
        }

        historyEls.modalTitle.textContent = `记录详情 #${data.id} - ${data.protocol_name || '未知协议'}`;
        const time = data.created_at ? new Date(data.created_at).toLocaleString('zh-CN') : '-';

        historyEls.modalContent.innerHTML = `
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 16px;">
            <div><strong>用户:</strong> ${data.username || '-'}</div>
            <div><strong>时间:</strong> ${time}</div>
            <div style="grid-column: span 2;"><strong>目标地址:</strong> <code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px;">${data.target_url || '-'}</code></div>
          </div>
          
          <div style="margin-bottom: 16px;">
            <h4 style="margin: 0 0 8px 0;">📤 请求参数</h4>
            <pre style="background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 8px; overflow: auto; max-height: 200px; margin: 0;">${JSON.stringify(data.request_body, null, 2)}</pre>
          </div>
          
          <div style="margin-bottom: 16px;">
            <h4 style="margin: 0 0 8px 0;">📥 响应结果</h4>
            <pre style="background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 8px; overflow: auto; max-height: 300px; margin: 0;">${JSON.stringify(data.response_body, null, 2)}</pre>
          </div>
          
          ${data.assertions && data.assertions.length > 0 ? `
            <div>
              <h4 style="margin: 0 0 8px 0;">✅ 断言结果</h4>
              <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                ${data.assertions.map(a => {
                  if (typeof a === 'object' && a.rule) {
                    const color = a.status === 'pass' ? '#22c55e' : (a.status === 'fail' ? '#ef4444' : '#f59e0b');
                    return `<span style="background: ${color}20; color: ${color}; padding: 4px 8px; border-radius: 4px; font-size: 13px;">${a.rule}: ${a.status}</span>`;
                  }
                  return `<span style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px; font-size: 13px;">${a}</span>`;
                }).join('')}
              </div>
            </div>
          ` : ''}
          
          <div style="margin-top: 20px; text-align: right;">
            <button class="btn" style="background: #ef4444;" onclick="HistoryModule.deleteRecord(${data.id})">
              <i class="fa-solid fa-trash"></i> 删除此记录
            </button>
          </div>
        `;

        historyEls.modal.style.display = 'flex';
      });
  }

  function deleteRecord(id) {
    if (!confirm('确定要删除这条记录吗？')) return;

    fetch(`/api/history/${id}`, { method: 'DELETE' })
      .then(res => res.json())
      .then(data => {
        if (data.ok) {
          historyEls.modal.style.display = 'none';
          loadHistoryTable(true);
        }
      });
  }

  function init() {
    historyEls = {
      tableBody: document.getElementById('historyTableBody'),
      filterUser: document.getElementById('historyFilterUser'),
      refreshBtn: document.getElementById('historyRefreshBtn'),
      clearBtn: document.getElementById('historyClearBtn'),
      modal: document.getElementById('historyDetailModal'),
      modalTitle: document.getElementById('historyDetailTitle'),
      modalContent: document.getElementById('historyDetailContent'),
      closeModal: document.getElementById('closeHistoryModal')
    };

    historyEls.refreshBtn.addEventListener('click', () => loadHistoryTable(true));

    historyEls.filterUser.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') loadHistoryTable(true);
    });

    historyEls.clearBtn.addEventListener('click', () => {
      if (!confirm('确定要清空所有历史记录吗？此操作不可恢复！')) return;

      fetch('/api/history/clear', { method: 'POST' })
        .then(res => res.json())
        .then(data => {
          if (data.ok) {
            loadHistoryTable(true);
          }
        });
    });

    historyEls.closeModal.addEventListener('click', () => {
      historyEls.modal.style.display = 'none';
    });

    historyEls.modal.addEventListener('click', (e) => {
      if (e.target === historyEls.modal) {
        historyEls.modal.style.display = 'none';
      }
    });
  }

  return { init, loadHistoryTable, viewDetail, deleteRecord };
})();
