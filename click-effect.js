(function () {
  var q = new URLSearchParams(window.location.search);
  var startX = q.get('startX') || '0';
  var startY = q.get('startY') || '0';
  var content = document.getElementById('content');
  content.style.setProperty('--start-x', startX + 'px');
  content.style.setProperty('--start-y', startY + 'px');
  content.style.animationPlayState = 'paused';
  content.style.opacity = '0';

  function restartAnimation() {
    content.style.animation = 'none';
    content.offsetHeight;
    content.style.animation = '';
    content.style.animationPlayState = 'running';
    content.style.opacity = '';
  }

  if (window.electronAPI && window.electronAPI.onEffectImageUrl) {
    window.electronAPI.onEffectImageUrl(function (dataUrl) {
      if (!dataUrl) {
        content.innerHTML = '<span class="placeholder">♥</span>';
        restartAnimation();
        return;
      }
      var img = new Image();
      img.onload = function () {
        content.innerHTML = '';
        content.appendChild(img);
        restartAnimation();
      };
      img.onerror = function () {
        content.innerHTML = '<span class="placeholder">♥</span>';
        restartAnimation();
      };
      img.src = dataUrl;
    });
  }
})();
