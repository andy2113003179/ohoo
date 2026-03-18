(function () {
  const characterListEl = document.getElementById('character-list');
  const soundListEl = document.getElementById('sound-list');

  let characters = ['default'];
  let sounds = ['ohh'];
  let currentCharacter = 'default';
  let currentSound = 'ohh';

  function renderCharacters() {
    characterListEl.innerHTML = '';
    characters.forEach((name) => {
      const src = `assets/characters/${name}.png`;
      const item = document.createElement('div');
      item.className = 'skin-item' + (name === currentCharacter ? ' active' : '');
      item.dataset.name = name;
      const img = document.createElement('img');
      img.src = src;
      img.alt = name;
      img.onerror = () => {
        img.style.display = 'none';
        const label = document.createElement('span');
        label.className = 'label';
        label.textContent = name;
        item.appendChild(label);
      };
      item.appendChild(img);
      item.addEventListener('click', () => {
        currentCharacter = name;
        document.querySelectorAll('.skin-item').forEach((el) => el.classList.remove('active'));
        item.classList.add('active');
        if (window.electronAPI) window.electronAPI.setCharacter(name);
      });
      characterListEl.appendChild(item);
    });
  }

  function renderSounds() {
    soundListEl.innerHTML = '';
    sounds.forEach((name) => {
      const item = document.createElement('div');
      item.className = 'sound-item' + (name === currentSound ? ' active' : '');
      item.textContent = name;
      item.addEventListener('click', () => {
        currentSound = name;
        document.querySelectorAll('.sound-item').forEach((el) => el.classList.remove('active'));
        item.classList.add('active');
        if (window.electronAPI) window.electronAPI.setSound(name);
      });
      soundListEl.appendChild(item);
    });
  }

  async function init() {
    if (window.electronAPI) {
      window.electronAPI.onInitStore((store) => {
        if (store.character) currentCharacter = store.character;
        if (store.sound) currentSound = store.sound;
        renderCharacters();
        renderSounds();
      });
      const assets = await window.electronAPI.getAssets();
      if (assets.characters && assets.characters.length) characters = assets.characters;
      if (assets.sounds && assets.sounds.length) sounds = assets.sounds;
    }
    renderCharacters();
    renderSounds();
  }

  init();
})();
