(function () {
  const page = document.body.dataset.page;
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  async function loadData(kind) {
    try {
      const response = await fetch(`data/${kind}.json`);
      if (!response.ok) throw new Error("Data file not found");
      return await response.json();
    } catch (error) {
      return [];
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function dateParts(value) {
    if (!value) return { day: "?", rest: "дата уточняется", full: "" };
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return { day: "?", rest: "дата уточняется", full: "" };
    return {
      day: date.toLocaleDateString("ru-RU", { day: "numeric" }),
      rest: date.toLocaleDateString("ru-RU", { month: "short", year: "numeric" }),
      full: date.toISOString().slice(0, 10)
    };
  }

  function formatDate(value) {
    if (!value) return "дата уточняется";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "дата уточняется";
    return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function tagRow(tags) {
    const safeTags = tags || [];
    if (!safeTags.length) return "";
    return `<div class="tag-row">${safeTags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>`;
  }

  function eventCard(event) {
    const date = dateParts(event.date);
    return `
      <article class="event-card">
        <time class="event-date" datetime="${escapeHtml(date.full)}">
          <span>${escapeHtml(date.day)}</span>
          <small>${escapeHtml(date.rest)}</small>
        </time>
        <div class="event-main">
          <p class="card-meta">${escapeHtml(event.time || "время уточняется")}</p>
          <h3>${escapeHtml(event.title)}</h3>
          <p>${escapeHtml(event.description)}</p>
          ${tagRow(event.tags)}
        </div>
        <div class="event-aside">
          <span class="event-type">${escapeHtml(event.type || "событие")}</span>
          <p class="card-meta">${escapeHtml(event.place || "место уточняется")}</p>
        </div>
      </article>
    `;
  }

  function projectCard(project, wide = false) {
    return `
      <article class="${wide ? "project-card" : "card"}">
        ${project.image ? `<img class="card-image" src="${escapeHtml(project.image)}" alt="${escapeHtml(project.title)}">` : ""}
        <div>
          <p class="card-meta">проект</p>
          <h3>${escapeHtml(project.title)}</h3>
          <p>${escapeHtml(project.description)}</p>
        </div>
        <div>
          <blockquote>${escapeHtml(project.quote)}</blockquote>
          ${tagRow(project.tags)}
        </div>
      </article>
    `;
  }

  function personCard(person) {
    return `
      <article class="person-card">
        ${person.image ? `<img class="person-photo" src="${escapeHtml(person.image)}" alt="${escapeHtml(person.name)}">` : `<div class="person-mark" aria-hidden="true">${escapeHtml((person.clownName || person.name || "?").slice(0, 1))}</div>`}
        <div>
          <p class="card-meta">${escapeHtml(person.clownName)}</p>
          <h3>${escapeHtml(person.name)}</h3>
          <p><strong>${escapeHtml(person.role)}</strong></p>
          <p>${escapeHtml(person.description)}</p>
          <blockquote>${escapeHtml(person.quote)}</blockquote>
          ${tagRow(person.tags)}
        </div>
      </article>
    `;
  }

  function storyCard(story, compact = false) {
    const bodyClass = compact ? "" : "collapsed";
    const button = compact ? "" : '<button class="read-more" type="button">читать полностью</button>';
    return `
      <article class="${compact ? "card" : "story-card"}">
        <div>
          <p class="card-meta">${escapeHtml(story.project)} · ${escapeHtml(story.author)}</p>
          <h3>${escapeHtml(story.title)}</h3>
          <p class="story-body ${bodyClass}">${escapeHtml(compact ? story.excerpt : story.text)}</p>
        </div>
        ${compact ? tagRow([story.consentStatus]) : `<p class="card-meta">Источник: ${escapeHtml(story.archiveSource)} · ${escapeHtml(story.consentStatus)}</p>${button}`}
      </article>
    `;
  }

  function galleryItem(item) {
    const hasImage = Boolean(item.image);
    return `
      <article class="gallery-item">
        ${hasImage ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">` : '<div class="gallery-placeholder" aria-hidden="true"><span></span></div>'}
        <div class="gallery-caption">
          <p class="card-meta">${escapeHtml(item.project)}${item.year ? " · " + escapeHtml(item.year) : ""}</p>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.caption)}</p>
          <p class="card-meta">Согласие: ${escapeHtml(item.consentStatus)}</p>
        </div>
      </article>
    `;
  }

  function bindReadMore() {
    document.querySelectorAll(".read-more").forEach((button) => {
      button.addEventListener("click", () => {
        const body = button.parentElement.querySelector(".story-body");
        const isCollapsed = body.classList.toggle("collapsed");
        button.textContent = isCollapsed ? "читать полностью" : "свернуть";
      });
    });
  }

  async function renderHome() {
    const [events, stories, projects] = await Promise.all([
      loadData("events"),
      loadData("stories"),
      loadData("projects")
    ]);
    const homeEvents = document.querySelector("#home-events");
    const homeStories = document.querySelector("#home-stories");
    const homeProjects = document.querySelector("#home-projects");
    if (homeEvents) homeEvents.innerHTML = events.slice(0, 3).map(eventCard).join("");
    if (homeStories) homeStories.innerHTML = stories.slice(0, 3).map((story) => storyCard(story, true)).join("");
    if (homeProjects) homeProjects.innerHTML = projects.slice(0, 4).map((project) => projectCard(project)).join("");
  }

  async function renderEvents() {
    const target = document.querySelector("#events-list");
    if (!target) return;
    const events = await loadData("events");
    target.innerHTML = events.map(eventCard).join("");
  }

  async function renderStories() {
    const target = document.querySelector("#stories-list");
    if (!target) return;
    const stories = await loadData("stories");
    target.innerHTML = stories.map((story) => storyCard(story)).join("");
    bindReadMore();
  }

  async function renderGallery() {
    const target = document.querySelector("#gallery-list");
    if (!target) return;
    const gallery = await loadData("gallery");
    const sections = [...new Set(gallery.map((item) => item.section || "Архив"))];
    target.innerHTML = sections.map((section) => {
      const items = gallery.filter((item) => (item.section || "Архив") === section);
      return `
        <section class="gallery-section">
          <div class="gallery-section-heading">
            <h2>${escapeHtml(section)}</h2>
            <span class="gallery-count">${items.length} фото</span>
          </div>
          <div class="gallery-grid">${items.map(galleryItem).join("")}</div>
        </section>
      `;
    }).join("");
  }

  async function renderPeople() {
    const target = document.querySelector("#people-list");
    if (!target) return;
    const people = await loadData("artists");
    target.innerHTML = people.map(personCard).join("");
  }

  async function renderProjects() {
    const target = document.querySelector("#projects-list");
    if (!target) return;
    const projects = await loadData("projects");
    target.innerHTML = projects.map((project) => projectCard(project, true)).join("");
  }

  if (page === "home") renderHome();
  if (page === "events") renderEvents();
  if (page === "stories") renderStories();
  if (page === "gallery") renderGallery();
  if (page === "people") renderPeople();
  if (page === "projects") renderProjects();
})();
