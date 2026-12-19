(() => {
  const areas = document.querySelectorAll('#anoint, #jewel-craft');
  areas.forEach(area => {
    let lastStatus;
    area.querySelectorAll('.copy-material').forEach(button => {
      const status = document.createElement('span');
      status.className = 'credit';
      status.setAttribute('role', 'status');
      button.after(status);
      button.hidden = false;
      button.addEventListener('click', async () => {
        const name = button.previousElementSibling.querySelector('.material-name');
        const material = name.textContent;
        if (lastStatus) lastStatus.textContent = '';
        lastStatus = status;
        try {
          await navigator.clipboard.writeText(material);
          status.textContent = ' 已复制：' + material;
        } catch {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(name);
          selection.removeAllRanges();
          selection.addRange(range);
          status.textContent = ' 已选中名称，请手动复制。';
        }
      });
    });
  });
})();
