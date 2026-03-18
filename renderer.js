(function () {
  const img = document.getElementById('character');
  const container = document.querySelector('.container');

  const ASSETS_BASE = 'assets';
  const EXTENSIONS = ['.png', '.gif', '.jpg', '.jpeg', '.webp'];

  let currentCharacter = 'default';
  let currentSound = 'ohh';
  let soundList = ['ohh'];
  let audioEl = null;

  function getCharacterSrc(name) {
    return `${ASSETS_BASE}/characters/${name}.png`;
  }

  function setCharacter(name) {
    currentCharacter = name || 'default';
    img.src = getCharacterSrc(currentCharacter);
    img.onerror = () => {
      img.src = 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect fill="%23ddd" width="120" height="120" rx="8"/><text x="60" y="65" text-anchor="middle" fill="%23999" font-size="14">角色</text></svg>'
      );
    };
  }

  function playRandomSound() {
    if (soundList.length === 0) return;
    const name = soundList[Math.floor(Math.random() * soundList.length)];
    const exts = ['.mp3', '.wav', '.ogg'];
    const src = `${ASSETS_BASE}/sounds/${name}${exts[0]}`;
    if (!audioEl) audioEl = new Audio();
    audioEl.src = src;
    audioEl.volume = 0.8;
    audioEl.play().catch(() => {});
  }

  function setSound(name) {
    currentSound = name || 'ohh';
    soundList = [currentSound];
  }

  function setSoundList(list) {
    if (Array.isArray(list) && list.length > 0) soundList = list;
  }

  function onClick() {
    img.classList.remove('click-scale', 'click-shake');
    const useShake = Math.random() > 0.5;
    img.classList.add(useShake ? 'click-shake' : 'click-scale');
    setTimeout(() => img.classList.remove('click-scale', 'click-shake'), 400);
    playRandomSound();
    if (window.electronAPI && window.electronAPI.showClickEffect) {
      window.electronAPI.showClickEffect(currentCharacter);
    }
  }

  // 任意位置拖动：按下移动=拖窗口，按下未移动即松开=点击
  const DRAG_THRESHOLD = 5;
  let drag = { active: false, startX: 0, startY: 0, hasMoved: false };
  function onMouseDown(e) {
    drag.active = true;
    drag.startX = e.screenX;
    drag.startY = e.screenY;
    drag.hasMoved = false;
  }
  function onMouseMove(e) {
    if (!drag.active) return;
    const dx = e.screenX - drag.startX;
    const dy = e.screenY - drag.startY;
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      drag.hasMoved = true;
      if (window.electronAPI && window.electronAPI.moveWindow) {
        window.electronAPI.moveWindow(dx, dy);
      }
      drag.startX = e.screenX;
      drag.startY = e.screenY;
    }
  }
  function onMouseUp(e) {
    if (!drag.active) return;
    if (!drag.hasMoved && container.contains(e.target)) {
      onClick();
    }
    drag.active = false;
  }
  document.addEventListener('mousedown', onMouseDown);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup', onMouseUp);

  if (window.electronAPI) {
    window.electronAPI.onInitStore((store) => {
      if (store.character) setCharacter(store.character);
      if (store.sound) setSound(store.sound);
    });
    window.electronAPI.onSoundList((list) => setSoundList(list));
    window.electronAPI.onUpdateCharacter((name) => setCharacter(name));
    window.electronAPI.onUpdateSound((name) => setSound(name));
  }

  setCharacter(currentCharacter);
})();
