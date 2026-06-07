const STORAGE_KEY = "shanesGolfNotesV1";

const sections = [
  {
    id: "general",
    title: "General",
    placeholder: "Example: Course management, practice goals, warmup routine, equipment notes."
  },
  {
    id: "driver",
    title: "Driver",
    placeholder: "Example: Tee ball higher, wide takeaway, full shoulder turn, swing through target."
  },
  {
    id: "stance",
    title: "Stance",
    placeholder: "Example: Feet shoulder width, slight knee flex, athletic posture, spine tilt away from target.",
    hasImageUpload: true
  },
  {
    id: "irons",
    title: "Irons",
    placeholder: "Example: Ball first contact, compress the ball, rotate through impact, finish balanced."
  },
  {
    id: "putting",
    title: "Putting",
    placeholder: "Example: Eyes over ball, rock shoulders, accelerate through impact, trust the read."
  }
];

let data = loadData();

document.addEventListener("DOMContentLoaded", () => {
  renderSections();
  setupSearch();

  const todayFocus = document.getElementById("todayFocus");
  todayFocus.value = data.todayFocus || "";
  todayFocus.addEventListener("input", () => {
    data.todayFocus = todayFocus.value;
    saveData();
  });
});

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return {
      todayFocus: "",
      sections: {}
    };
  }

  try {
    return JSON.parse(saved);
  } catch {
    return {
      todayFocus: "",
      sections: {}
    };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function ensureSectionData(sectionId) {
  if (!data.sections[sectionId]) {
    data.sections[sectionId] = {
      notes: "",
      videos: [],
      image: ""
    };
  }
  return data.sections[sectionId];
}

function renderSections() {
  const container = document.getElementById("sections");
  container.innerHTML = "";

  sections.forEach(section => {
    const sectionData = ensureSectionData(section.id);

    const card = document.createElement("section");
    card.className = "panel section-card";
    card.dataset.title = section.title.toLowerCase();
    card.dataset.sectionId = section.id;

    card.innerHTML = `
      <div class="section-header">
        <h2>${section.title}</h2>
      </div>
      <div class="section-body">
        <h3>Notes</h3>
        <textarea class="notes-input" data-notes-for="${section.id}" placeholder="${section.placeholder}">${escapeHtml(sectionData.notes)}</textarea>
        ${section.hasImageUpload ? imageUploadMarkup(section.id, sectionData.image) : ""}
        <h3>Videos</h3>
        <p class="hint">Paste a YouTube link and save it to this section.</p>
        <div class="video-row">
          <input type="url" data-video-input="${section.id}" placeholder="Paste YouTube link" />
          <button type="button" data-add-video="${section.id}">Add Video</button>
        </div>
        <ul class="video-list" data-video-list="${section.id}"></ul>
      </div>
    `;

    container.appendChild(card);
    renderVideoList(section.id);
  });

  attachEvents();
}

function imageUploadMarkup(sectionId, imageData) {
  return `
    <h3>Image Upload</h3>
    <div class="image-upload-box">
      <p class="hint">Upload a stance, setup, or swing reference image. It saves on this device.</p>
      <input type="file" accept="image/*" data-image-input="${sectionId}" />
      <img class="image-preview" data-image-preview="${sectionId}" src="${imageData || ""}" alt="Uploaded stance reference" style="display:${imageData ? "block" : "none"};" />
      <div class="image-actions">
        <button type="button" class="secondary-button" data-clear-image="${sectionId}">Clear Image</button>
      </div>
    </div>
  `;
}

function attachEvents() {
  document.querySelectorAll("[data-notes-for]").forEach(textarea => {
    textarea.addEventListener("input", event => {
      const sectionId = event.target.dataset.notesFor;
      ensureSectionData(sectionId).notes = event.target.value;
      saveData();
    });
  });

  document.querySelectorAll("[data-add-video]").forEach(button => {
    button.addEventListener("click", event => {
      const sectionId = event.target.dataset.addVideo;
      addVideo(sectionId);
    });
  });

  document.querySelectorAll("[data-video-input]").forEach(input => {
    input.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        addVideo(event.target.dataset.videoInput);
      }
    });
  });

  document.querySelectorAll("[data-image-input]").forEach(input => {
    input.addEventListener("change", event => {
      const sectionId = event.target.dataset.imageInput;
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        ensureSectionData(sectionId).image = reader.result;
        saveData();
        const preview = document.querySelector(`[data-image-preview="${sectionId}"]`);
        preview.src = reader.result;
        preview.style.display = "block";
      };
      reader.readAsDataURL(file);
    });
  });

  document.querySelectorAll("[data-clear-image]").forEach(button => {
    button.addEventListener("click", event => {
      const sectionId = event.target.dataset.clearImage;
      ensureSectionData(sectionId).image = "";
      saveData();
      const preview = document.querySelector(`[data-image-preview="${sectionId}"]`);
      const input = document.querySelector(`[data-image-input="${sectionId}"]`);
      preview.src = "";
      preview.style.display = "none";
      input.value = "";
    });
  });
}

function addVideo(sectionId) {
  const input = document.querySelector(`[data-video-input="${sectionId}"]`);
  const url = input.value.trim();

  if (!url) return;
  if (!isValidUrl(url)) {
    alert("Please paste a valid YouTube link.");
    return;
  }

  const sectionData = ensureSectionData(sectionId);
  sectionData.videos.push(url);
  input.value = "";
  saveData();
  renderVideoList(sectionId);
}

function renderVideoList(sectionId) {
  const list = document.querySelector(`[data-video-list="${sectionId}"]`);
  if (!list) return;

  const sectionData = ensureSectionData(sectionId);
  list.innerHTML = "";

  sectionData.videos.forEach((url, index) => {
    const item = document.createElement("li");
    item.className = "video-item";
    item.innerHTML = `
      <a href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>
      <button type="button" aria-label="Remove video">Remove</button>
    `;

    item.querySelector("button").addEventListener("click", () => {
      sectionData.videos.splice(index, 1);
      saveData();
      renderVideoList(sectionId);
    });

    list.appendChild(item);
  });
}

function setupSearch() {
  const searchInput = document.getElementById("searchInput");
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();

    document.querySelectorAll(".section-card").forEach(card => {
      const sectionId = card.dataset.sectionId;
      const sectionData = ensureSectionData(sectionId);
      const haystack = [
        card.dataset.title,
        sectionData.notes,
        ...(sectionData.videos || [])
      ].join(" ").toLowerCase();

      card.classList.toggle("hidden", query && !haystack.includes(query));
    });
  });
}

function isValidUrl(value) {
  try {
    const url = new URL(value);
    return url.hostname.includes("youtube.com") || url.hostname.includes("youtu.be");
  } catch {
    return false;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
