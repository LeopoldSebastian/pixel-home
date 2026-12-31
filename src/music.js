// 音乐窗口和底栏共用播放器。导入曲目保存在当前浏览器的 IndexedDB。
export function createMusicPlayer(config, onStateChange) {
  const $ = (selector) => document.querySelector(selector);
  const media = $("#music-audio");
  let mode = "single";
  try {
    mode =
      localStorage.getItem("orbit-play-mode") === "sequential"
        ? "sequential"
        : "single";
  } catch {
    /* Use single repeat. */
  }
  media.loop = mode === "single";
  media.preload = "metadata";
  const volumeControl = $("#music-volume");
  let volume = 0.1;
  let audioContext;
  let gain;
  media.volume = volume;
  volumeControl.value = String(volume);
  function applyVolume() {
    volume = Math.max(0, Math.min(1, Number(volumeControl.value)));
    if (gain) gain.gain.setTargetAtTime(volume, audioContext.currentTime, 0.02);
    else media.volume = volume;
    media.muted = volume === 0;
    volumeControl.setAttribute("aria-valuetext", `${Math.round(volume * 100)}%`);
  }
  function prepareAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioContext) {
      audioContext = new AudioContext();
      const source = audioContext.createMediaElementSource(media);
      gain = audioContext.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(audioContext.destination);
      media.volume = 1;
    }
    return audioContext.resume();
  }
  const tracks = new Map(
    config.tracks.map((track) => [track.id, { ...track }]),
  );
  let selected = config.tracks[0].id;
  let playing = false;
  let generation = 0;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  }
  const seek = $("#music-seek");
  let scrubbing = false;
  function updateProgress() {
    if (scrubbing) return;
    $("#music-elapsed").textContent = formatTime(media.currentTime);
    $("#music-duration").textContent = formatTime(media.duration);
    $("#music-seek").disabled = !Number.isFinite(media.duration);
    $("#music-seek").value = media.duration
      ? (media.currentTime / media.duration) * 100
      : 0;
  }
  function render(message) {
    const track = tracks.get(selected);
    $("#track-title").textContent = track.title;
    $("#track-artist").textContent = track.artist;
    $("#music-status").textContent =
      message || (playing ? "正在播放" : "已就绪");
    document
      .querySelectorAll("#music-library [data-track]")
      .forEach((button) => {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.track === selected),
        );
      });
    $(".record-art").classList.toggle("spinning", playing);
    updateProgress();
  }
  function notify(message) {
    render(message);
    onStateChange(playing, message);
  }
  function stop() {
    generation++;
    media.pause();
    playing = false;
  }
  function loadSelected() {
    media.src = tracks.get(selected).src;
    media.load();
  }
  async function play() {
    const request = ++generation;
    try {
      await prepareAudio();
      if (request !== generation) return;
      await media.play();
      if (request !== generation) return;
      playing = true;
      notify("正在播放");
    } catch (error) {
      if (request !== generation) return;
      playing = false;
      notify(
        error.name === "NotAllowedError"
          ? "请点击播放以开启声音。"
          : "音频暂时无法播放，请重试。",
      );
    }
  }
  function selectTrack(id) {
    const resume = playing;
    stop();
    selected = id;
    loadSelected();
    notify();
    if (resume) play();
  }
  function addTrack(track) {
    tracks.set(track.id, track);
    const button = document.createElement("button");
    button.textContent = track.title;
    button.dataset.track = track.id;
    button.onclick = () => selectTrack(track.id);
    const row = document.createElement("div");
    row.className = "music-library-row";
    row.append(button);
    if (track.src.startsWith("blob:")) {
      const remove = document.createElement("button");
      remove.textContent = "×";
      remove.className = "remove-track";
      remove.setAttribute("aria-label", `移除${track.title}`);
      remove.onclick = async () => {
        remove.disabled = true;
        try {
          const db = await database;
          await new Promise((resolve, reject) => {
            const transaction = db.transaction("tracks", "readwrite");
            transaction.objectStore("tracks").delete(track.id);
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
          });
          if (selected === track.id) selectTrack(config.tracks[0].id);
          tracks.delete(track.id);
          row.remove();
          URL.revokeObjectURL(track.src);
        } catch {
          remove.disabled = false;
          notify("移除失败，请重试。");
        }
      };
      row.append(remove);
    }
    $("#music-library").append(row);
  }
  config.tracks.forEach(addTrack);

  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open("orbit-music", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("tracks", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("音乐存储暂时不可用"));
  });
  database
    .then((db) => {
      const request = db.transaction("tracks").objectStore("tracks").getAll();
      request.onsuccess = () => {
        request.result.forEach((record) => {
          if (tracks.has(record.id)) return;
          addTrack({
            id: record.id,
            title: record.title,
            artist: "本地音频",
            src: URL.createObjectURL(record.file),
          });
        });
        render();
      };
    })
    .catch(() => {
      $("#music-storage-note").textContent =
        "浏览器存储不可用，导入歌曲仅在本次页面内有效。";
    });

  $("#music-file").onchange = (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    const accepted = files.filter(
      (file) => !file.type || file.type.startsWith("audio/"),
    );
    if (!accepted.length) {
      notify("请选择音频文件。");
      return;
    }
    const records = accepted.map((file) => ({
      id: crypto.randomUUID(),
      title: file.name.replace(/\.[^.]+$/, ""),
      file,
    }));
    records.forEach((record) =>
      addTrack({
        id: record.id,
        title: record.title,
        artist: "本地音频",
        src: URL.createObjectURL(record.file),
      }),
    );
    selectTrack(records[0].id);
    play();
    database
      .then(
        (db) =>
          new Promise((resolve, reject) => {
            const transaction = db.transaction("tracks", "readwrite");
            records.forEach((record) =>
              transaction.objectStore("tracks").put(record),
            );
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
          }),
      )
      .catch(() => {
        $("#music-storage-note").textContent =
          "保存失败，刚导入的歌曲仅在本次页面内有效。";
      });
  };
  volumeControl.oninput = applyVolume;
  volumeControl.onchange = applyVolume;
  applyVolume();
  seek.onpointerdown = () => { scrubbing = true; };
  seek.oninput = () => {
    const time = Number(seek.value)*media.duration/100;
    if (!Number.isFinite(time)) return;
    $("#music-elapsed").textContent = formatTime(time);
    if (!scrubbing) media.currentTime = time;
  };
  function finishSeek() {
    if (!scrubbing) return;
    scrubbing = false;
    seek.oninput();
  }
  seek.onchange = finishSeek;
  window.addEventListener("pointerup", finishSeek);
  window.addEventListener("pointercancel", () => { scrubbing = false; updateProgress(); });
  media.onemptied = () => { scrubbing = false; updateProgress(); };
  $("#music-mode").value = mode;
  $("#music-mode").onchange = (event) => {
    mode = event.target.value;
    media.loop = mode === "single";
    try {
      localStorage.setItem("orbit-play-mode", mode);
    } catch {
      /* Playback still works. */
    }
  };
  media.onended = () => {
    if (mode !== "sequential") return;
    const ids = [...tracks.keys()];
    const next = ids.indexOf(selected) + 1;
    if (next < ids.length) selectTrack(ids[next]);
    else {
      stop();
      notify("歌单播放完毕");
    }
  };

  media.ontimeupdate = updateProgress;
  media.onloadedmetadata = updateProgress;
  media.onerror = () => {
    stop();
    notify("音频加载失败，请检查文件后重试。");
  };
  $("#netease-form").onsubmit = (event) => {
    event.preventDefault();
    try {
      const url = new URL($("#netease-link").value);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        !["music.163.com", "y.music.163.com"].includes(url.hostname)
      )
        throw new Error();
      window.open(url.href, "_blank", "noopener,noreferrer");
      $("#netease-status").textContent = "已在新标签页打开网易云。";
    } catch {
      $("#netease-status").textContent =
        "请输入 music.163.com 或 y.music.163.com 的分享链接。";
    }
  };
  loadSelected();
  render();
  return {
    play,
    pause() {
      stop();
      notify("已暂停");
    },
    get title() {
      return tracks.get(selected).title;
    },
  };
}
