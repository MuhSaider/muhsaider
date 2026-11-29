const nav = document.getElementById("nav");
const menuBtn = document.getElementById("menuBtn");

if (nav && menuBtn) {
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    menuBtn.textContent = open ? "Tutup" : "Menu";
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Buka menu");
      menuBtn.textContent = "Menu";
    });
  });
}

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
