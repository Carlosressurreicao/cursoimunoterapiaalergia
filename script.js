const menuToggle = document.querySelector("[data-menu-toggle]");
const nav = document.querySelector("[data-nav]");

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      nav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });
}

document.querySelectorAll("[data-tabs]").forEach((tabs) => {
  const buttons = tabs.querySelectorAll("[data-tab]");
  const panels = tabs.querySelectorAll("[data-panel]");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.getAttribute("data-tab");

      buttons.forEach((item) => item.classList.toggle("is-active", item === button));
      panels.forEach((panel) => {
        panel.classList.toggle("is-active", panel.getAttribute("data-panel") === target);
      });
    });
  });
});

const photoLightbox = document.querySelector("[data-photo-lightbox]");
const photoLightboxImage = document.querySelector("[data-photo-lightbox-image]");
const photoLightboxClose = document.querySelector("[data-photo-lightbox-close]");

if (photoLightbox && photoLightboxImage instanceof HTMLImageElement) {
  const closePhotoLightbox = () => {
    photoLightbox.classList.remove("is-open");
    photoLightbox.setAttribute("aria-hidden", "true");
    photoLightboxImage.removeAttribute("src");
    photoLightboxImage.alt = "";
  };

  document.querySelectorAll(".gallery-grid img").forEach((image) => {
    image.setAttribute("tabindex", "0");
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", "Ampliar foto");

    const openPhotoLightbox = () => {
      if (!(image instanceof HTMLImageElement)) {
        return;
      }

      photoLightboxImage.src = image.currentSrc || image.src;
      photoLightboxImage.alt = image.alt;
      photoLightbox.classList.add("is-open");
      photoLightbox.setAttribute("aria-hidden", "false");
    };

    image.addEventListener("click", openPhotoLightbox);
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPhotoLightbox();
      }
    });
  });

  photoLightboxClose?.addEventListener("click", closePhotoLightbox);
  photoLightbox.addEventListener("click", (event) => {
    if (event.target === photoLightbox) {
      closePhotoLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && photoLightbox.classList.contains("is-open")) {
      closePhotoLightbox();
    }
  });
}

document.querySelectorAll("[data-video-playlist]").forEach((player) => {
  const cover = player.querySelector("[data-playlist-cover]");
  const playButton = player.querySelector(".playlist-play");
  const videoStart = player.querySelector(".testimonial-video-start");
  const videoStartButton = player.querySelector(".video-start-button");
  const video = player.querySelector("[data-playlist-video]");
  const status = player.querySelector("[data-playlist-status]");
  const playlistData = player.querySelector("[data-playlist-items]");

  if (!(video instanceof HTMLVideoElement) || !playlistData) {
    return;
  }

  let videos = [];

  try {
    videos = JSON.parse(playlistData.textContent || "[]");
  } catch {
    videos = [];
  }

  if (!videos.length) {
    return;
  }

  let currentIndex = 0;

  const updateVideo = () => {
    video.src = videos[currentIndex];
    video.load();

    if (status) {
      status.textContent = `Vídeo ${currentIndex + 1} de ${videos.length}`;
    }
  };

  const startPlaylist = () => {
    videoStart?.classList.add("is-playing");
    videoStartButton?.classList.add("is-hidden");
    video.play();
  };

  playButton?.addEventListener("click", startPlaylist);
  videoStartButton?.addEventListener("click", startPlaylist);

  video.addEventListener("play", () => {
    videoStart?.classList.add("is-playing");
    videoStartButton?.classList.add("is-hidden");
  });

  video.addEventListener("ended", () => {
    if (currentIndex < videos.length - 1) {
      currentIndex += 1;
      updateVideo();
      video.play();
      return;
    }

    currentIndex = 0;

    if (status) {
      status.textContent = videos.length === 1 ? "Vídeo assistido" : `${videos.length} vídeos assistidos`;
    }
  });
});
