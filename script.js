let allMovies = [];
let activeCategory = "all";
let swiper = null;

async function fetchMovies() {
  try {
    const res = await fetch("http://localhost:3000/movies");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allMovies = await res.json();
    initSwiper();
    filterMovies();
  } catch (err) {
    document.getElementById("movieGrid").innerHTML = `
      <div class="error-state">
        <div class="error-icon">⚠</div>
        <p>Could not reach <code>http://localhost:3000/movies</code></p>
        <small>${err.message}</small>
      </div>`;
    updateStats([]);
  }
}

function initSwiper() {
  const wrapper = document.querySelector(".swiper-wrapper");
  wrapper.innerHTML = "";

  const featured = [...allMovies]
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 12);

  featured.forEach((m) => {
    const slide = document.createElement("div");
    slide.className = "swiper-slide";

    const poster = m.poster || m.image || m.poster_url || m.img || "";
    const year = m.year ?? m.release_year ?? "";
    const rating = m.rating ?? m.vote_average ?? "";

    slide.innerHTML = `
      <div class="slide-inner">
        ${poster ? `<img src="${poster}" alt="${m.title}" loading="lazy" />` : `<div class="no-poster">${m.title?.charAt(0) ?? "?"}</div>`}
        <div class="slide-overlay">
          <span class="slide-badge">${rating ? "★ " + Number(rating).toFixed(1) : ""}</span>
          <h3 class="slide-title">${m.title ?? "Untitled"}</h3>
          ${year ? `<span class="slide-year">${year}</span>` : ""}
        </div>
      </div>`;
    wrapper.appendChild(slide);
  });

  if (swiper) swiper.destroy(true, true);
  swiper = new Swiper(".swiper", {
    loop: true,
    autoplay: { delay: 3200, disableOnInteraction: false },
    scrollbar: { el: ".swiper-scrollbar", draggable: true },
    effect: "creative",
    creativeEffect: {
      prev: { shadow: true, translate: ["-120%", 0, -500] },
      next: { translate: ["100%", 0, 0] },
    },
  });
}


function setCategory(btn) {
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  btn.classList.add("active");
  activeCategory = btn.dataset.cat;
  filterMovies();
}

function filterMovies() {
  const query = (document.getElementById("searchInput")?.value ?? "").toLowerCase();
  const sort = document.getElementById("sort")?.value ?? "default";

  let list = allMovies.filter((m) => {
    const title = (m.title ?? "").toLowerCase();
    const genre = m.genre ?? m.category ?? m.genres ?? "";
    const genreStr = Array.isArray(genre) ? genre.join(" ") : String(genre);

    const matchSearch = title.includes(query);
    const matchCat =
      activeCategory === "all" ||
      genreStr.toLowerCase().includes(activeCategory.toLowerCase());
    return matchSearch && matchCat;
  });

  if (sort === "rating")     list.sort((a, b) => (b.rating ?? b.vote_average ?? 0) - (a.rating ?? a.vote_average ?? 0));
  else if (sort === "year_desc") list.sort((a, b) => (b.year ?? b.release_year ?? 0) - (a.year ?? a.release_year ?? 0));
  else if (sort === "year_asc")  list.sort((a, b) => (a.year ?? a.release_year ?? 0) - (b.year ?? b.release_year ?? 0));
  else if (sort === "letter") list.sort((a, b) => (a.title ?? "").localeCompare(b.title ?? ""));

  renderGrid(list);
  updateStats(list);
}

function renderGrid(movies) {
  const grid = document.getElementById("movieGrid");

  if (!movies.length) {
    grid.innerHTML = `<div class="empty-state"><span>🎬</span><p>No movies match your search.</p></div>`;
    return;
  }

  grid.innerHTML = movies.map((m, i) => {
    const poster   = m.poster || m.image || m.poster_url || m.img || "";
    const title    = m.title ?? "Untitled";
    const year     = m.year ?? m.release_year ?? "";
    const rating   = m.rating ?? m.vote_average ?? "";
    const genre    = m.genre ?? m.category ?? m.genres ?? "";
    const genreStr = Array.isArray(genre) ? genre.join(", ") : String(genre);
    const desc     = m.description ?? m.overview ?? m.plot ?? "";
    const stars    = rating ? ratingStars(Number(rating)) : "";
    const ratingNum = rating ? Number(rating).toFixed(1) : "";

    return `
    <article class="card" style="animation-delay:${(i % 20) * 40}ms">
      <div class="card-poster">
        ${poster
          ? `<img src="${poster}" alt="${title}" loading="lazy" />`
          : `<div class="card-poster-placeholder">${title.charAt(0)}</div>`}
        <div class="card-shine"></div>
        ${ratingNum ? `<div class="card-rating"><span class="star-icon">★</span>${ratingNum}</div>` : ""}
        ${year ? `<div class="card-year">${year}</div>` : ""}
      </div>
      <div class="card-body">
        <h2 class="card-title">${title}</h2>
        ${genreStr ? `<div class="card-genre">${genreStr}</div>` : ""}
        ${stars ? `<div class="card-stars">${stars}</div>` : ""}
        ${desc ? `<p class="card-desc">${desc.slice(0, 110)}${desc.length > 110 ? "…" : ""}</p>` : ""}
      </div>
    </article>`;
  }).join("");
}

function ratingStars(r) {
  const scale = r > 5 ? r / 2 : r;
  const full  = Math.floor(scale);
  const half  = scale - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return (
    '<span class="stars">' +
    "★".repeat(full) +
    (half ? "½" : "") +
    '<span class="star-empty">' + "★".repeat(empty) + "</span>" +
    "</span>"
  );
}

function updateStats(list) {
  const countLabel = document.getElementById("countLabel");
  const avgLabel   = document.getElementById("avgRating");
  if (countLabel) countLabel.innerHTML = `Showing <strong>${list.length}</strong> movie${list.length !== 1 ? "s" : ""}`;
  if (avgLabel) {
    const ratings = list.map((m) => m.rating ?? m.vote_average).filter((r) => r != null && !isNaN(r));
    if (ratings.length) {
      const avg = (ratings.reduce((a, b) => a + Number(b), 0) / ratings.length).toFixed(1);
      avgLabel.innerHTML = `Avg rating <strong>★ ${avg}</strong>`;
    } else {
      avgLabel.innerHTML = "";
    }
  }
}

window.addEventListener("scroll", () => {
  const btn = document.getElementById("scrollBtn");
  if (btn) btn.classList.toggle("visible", window.scrollY > 400);
});

fetchMovies();

window.filterMovies  = filterMovies;
window.setCategory   = setCategory;